-- ==============================================================================
-- SERVENTICA PARTNER ENGINE: PHASE 04 ACTIVE JOB LIFECYCLE & DISPATCH ACCEPTANCE
-- Grants execute permissions, establishes RLS policies for active execution,
-- and configures Realtime publication for dispatch and booking synchronization.
-- ==============================================================================

-- 1. Grant EXECUTE permissions on job lifecycle and dispatch RPCs
GRANT EXECUTE ON FUNCTION public.accept_dispatch_offer(UUID, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_dispatch_offer(UUID, UUID, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.transition_partner_job_status(UUID, UUID, TEXT, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_instant_dispatch_wave(UUID, UUID, NUMERIC, NUMERIC, INT, INT) TO authenticated, service_role;

-- 2. Partner RLS policies for Bookings table
DROP POLICY IF EXISTS "Partners can read assigned bookings" ON public.bookings;
CREATE POLICY "Partners can read assigned bookings" ON public.bookings
  FOR SELECT USING (
    -- Customer owns booking
    auth.uid() = customer_id
    -- Partner assigned to booking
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

DROP POLICY IF EXISTS "Partners can update assigned bookings" ON public.bookings;
CREATE POLICY "Partners can update assigned bookings" ON public.bookings
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.professionals p
      WHERE p.id = bookings.partner_id
      AND p.user_id = auth.uid()
    )
  );

-- 3. Partner RLS policies for Addresses
DROP POLICY IF EXISTS "Partners can read customer addresses" ON public.addresses;
CREATE POLICY "Partners can read customer addresses" ON public.addresses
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

-- 4. Partner RLS policies for Booking Items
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

-- 5. Realtime publication ensures both apps sync order events instantly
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

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
END $$;
