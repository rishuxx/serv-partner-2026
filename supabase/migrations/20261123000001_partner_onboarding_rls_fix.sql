-- Migration: Fix Partner Onboarding RLS and Profile Verification
-- Allows authenticated users to insert and update their own professional profile during onboarding,
-- and allows them to view their profile even before verification.

-- 1. Ensure RLS is enabled on public.professionals
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;

-- 2. Drop any conflicting/restrictive policies
DROP POLICY IF EXISTS "Public can view active professionals" ON public.professionals;
DROP POLICY IF EXISTS "Partners can view own profile" ON public.professionals;
DROP POLICY IF EXISTS "Partners can insert own profile" ON public.professionals;
DROP POLICY IF EXISTS "Partners can update own profile" ON public.professionals;
DROP POLICY IF EXISTS "Allow authenticated to insert professional" ON public.professionals;
DROP POLICY IF EXISTS "Allow authenticated to update professional" ON public.professionals;

-- 3. SELECT Policy:
-- - Anyone (public/customer) can view active and verified professionals
-- - Authenticated partners can view their own profile regardless of verification status
CREATE POLICY "Partners can view own profile" ON public.professionals
  FOR SELECT
  USING (
    auth.uid() = user_id 
    OR (is_active = TRUE AND is_verified = TRUE)
    OR auth.role() = 'service_role'
  );

-- 4. INSERT Policy:
-- - Authenticated partner can insert their own profile row
CREATE POLICY "Partners can insert own profile" ON public.professionals
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id 
    OR auth.role() = 'service_role'
  );

-- 5. UPDATE Policy:
-- - Authenticated partner can update their profile information
CREATE POLICY "Partners can update own profile" ON public.professionals
  FOR UPDATE
  USING (
    auth.uid() = user_id 
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    auth.uid() = user_id 
    OR auth.role() = 'service_role'
  );

-- 6. Ensure related tables also permit partner inserts/updates
ALTER TABLE IF EXISTS public.professional_service_skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Partners manage own skills" ON public.professional_service_skills;
CREATE POLICY "Partners manage own skills" ON public.professional_service_skills
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.professionals p
      WHERE p.id = professional_service_skills.professional_id
      AND p.user_id = auth.uid()
    )
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.professionals p
      WHERE p.id = professional_service_skills.professional_id
      AND p.user_id = auth.uid()
    )
    OR auth.role() = 'service_role'
  );

ALTER TABLE IF EXISTS public.partner_presence_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Partners manage own presence" ON public.partner_presence_sessions;
CREATE POLICY "Partners manage own presence" ON public.partner_presence_sessions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.professionals p
      WHERE p.id = partner_presence_sessions.partner_id
      AND p.user_id = auth.uid()
    )
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.professionals p
      WHERE p.id = partner_presence_sessions.partner_id
      AND p.user_id = auth.uid()
    )
    OR auth.role() = 'service_role'
  );

-- 7. SECURITY DEFINER RPC for atomic onboarding submission
CREATE OR REPLACE FUNCTION public.submit_partner_onboarding_rpc(
  p_user_id UUID,
  p_full_name TEXT,
  p_phone TEXT,
  p_avatar_url TEXT,
  p_metadata JSONB,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_city TEXT,
  p_service_radius DOUBLE PRECISION
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof_id UUID;
  v_prof_record RECORD;
BEGIN
  -- Insert or update professional
  INSERT INTO public.professionals (
    user_id,
    full_name,
    phone,
    avatar_url,
    rating,
    total_jobs,
    is_active,
    is_verified,
    metadata
  )
  VALUES (
    p_user_id,
    p_full_name,
    p_phone,
    p_avatar_url,
    4.90,
    0,
    FALSE,
    FALSE,
    p_metadata
  )
  ON CONFLICT (user_id) 
  DO UPDATE SET
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    avatar_url = COALESCE(EXCLUDED.avatar_url, professionals.avatar_url),
    metadata = EXCLUDED.metadata,
    updated_at = NOW()
  RETURNING * INTO v_prof_record;

  v_prof_id := v_prof_record.id;

  -- Upsert presence session
  IF v_prof_id IS NOT NULL AND p_lat IS NOT NULL AND p_lng IS NOT NULL THEN
    INSERT INTO public.partner_presence_sessions (
      partner_id,
      status,
      current_latitude,
      current_longitude,
      accuracy_meters,
      last_heartbeat_at,
      metadata
    )
    VALUES (
      v_prof_id,
      'OFFLINE',
      p_lat,
      p_lng,
      10,
      NOW(),
      jsonb_build_object('city', p_city, 'service_radius_km', p_service_radius, 'app', 'serv-partner')
    )
    ON CONFLICT (partner_id)
    DO UPDATE SET
      current_latitude = EXCLUDED.current_latitude,
      current_longitude = EXCLUDED.current_longitude,
      last_heartbeat_at = NOW(),
      metadata = EXCLUDED.metadata;
  END IF;

  RETURN to_jsonb(v_prof_record);
END;
$$;
