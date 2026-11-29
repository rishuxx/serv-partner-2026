-- ==============================================================================
-- SERVENTICA PARTNER ENGINE: PHASE 03 & PHASE 04 PERMISSIONS & REALTIME
-- Enables automated presence heartbeats, dispatch offer feeds, and atomic acceptances
-- ==============================================================================

-- 1. Grant EXECUTE permissions on Heartbeat & Dispatch RPCs to authenticated partners
GRANT EXECUTE ON FUNCTION public.update_partner_presence_heartbeat(UUID, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_dispatch_offer(UUID, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_dispatch_offer(UUID, UUID, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.transition_partner_job_status(UUID, UUID, TEXT, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_instant_dispatch_wave(UUID, UUID, NUMERIC, NUMERIC, INT, INT) TO authenticated, service_role;

-- 2. Ensure RLS policies for dispatch_offers and dispatch_requests allow partners to view and receive assignments
DROP POLICY IF EXISTS "Partners can view assigned offers" ON public.dispatch_offers;
CREATE POLICY "Partners can view assigned offers" ON public.dispatch_offers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.professionals p 
      WHERE p.id = dispatch_offers.partner_id 
      AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Partners can update assigned offers" ON public.dispatch_offers;
CREATE POLICY "Partners can update assigned offers" ON public.dispatch_offers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.professionals p 
      WHERE p.id = dispatch_offers.partner_id 
      AND p.user_id = auth.uid()
    )
  );

-- Allow partners to view dispatch requests for offers assigned to them
DROP POLICY IF EXISTS "Partners can view dispatch requests" ON public.dispatch_requests;
CREATE POLICY "Partners can view dispatch requests" ON public.dispatch_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.dispatch_offers doff
      JOIN public.professionals p ON p.id = doff.partner_id
      WHERE doff.dispatch_request_id = dispatch_requests.id
      AND p.user_id = auth.uid()
    )
    OR assigned_partner_id IN (
      SELECT p.id FROM public.professionals p WHERE p.user_id = auth.uid()
    )
  );

-- Allow partners to view booking details assigned to them or offered to them
DROP POLICY IF EXISTS "Partners can view offered and assigned bookings" ON public.bookings;
CREATE POLICY "Partners can view offered and assigned bookings" ON public.bookings
  FOR SELECT USING (
    -- Customer owns booking
    auth.uid() = customer_id
    -- Partner assigned to booking (in professionals)
    OR EXISTS (
      SELECT 1 FROM public.professionals p
      WHERE p.id = bookings.partner_id
      AND p.user_id = auth.uid()
    )
    -- Partner has an active offer for booking
    OR EXISTS (
      SELECT 1 FROM public.dispatch_offers doff
      JOIN public.dispatch_requests dr ON dr.id = doff.dispatch_request_id
      JOIN public.professionals p ON p.id = doff.partner_id
      WHERE dr.booking_id = bookings.id
      AND p.user_id = auth.uid()
    )
  );

-- Allow partners to view booking items for their bookings
DROP POLICY IF EXISTS "Partners can view booking items" ON public.booking_items;
CREATE POLICY "Partners can view booking items" ON public.booking_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_items.booking_id
      AND (
        b.customer_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.professionals p
          WHERE p.id = b.partner_id
          AND p.user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM public.dispatch_offers doff
          JOIN public.dispatch_requests dr ON dr.id = doff.dispatch_request_id
          JOIN public.professionals p ON p.id = doff.partner_id
          WHERE dr.booking_id = b.id
          AND p.user_id = auth.uid()
        )
      )
    )
  );

-- Allow partners to read customer address for offered/assigned bookings
DROP POLICY IF EXISTS "Partners can read customer addresses for bookings" ON public.addresses;
CREATE POLICY "Partners can read customer addresses for bookings" ON public.addresses
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.address_id = addresses.id
      AND (
        EXISTS (
          SELECT 1 FROM public.professionals p
          WHERE p.id = b.partner_id
          AND p.user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM public.dispatch_offers doff
          JOIN public.dispatch_requests dr ON dr.id = doff.dispatch_request_id
          JOIN public.professionals p ON p.id = doff.partner_id
          WHERE dr.booking_id = b.id
          AND p.user_id = auth.uid()
        )
      )
    )
  );

-- 3. Add dispatch_offers and dispatch_requests to Supabase Realtime publication
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.dispatch_offers;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.dispatch_requests;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
END $$;
