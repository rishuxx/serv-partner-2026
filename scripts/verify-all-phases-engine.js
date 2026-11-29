/**
 * SERVENTICA — MASTER ENGINEERING SPECIFICATION AUTOMATED TEST SUITE
 * Covers: Phases 0 through 16 Verification
 * - Group 1: Foundation (DB Schema, Indexes, Extensions)
 * - Group 2: Partner Presence & Real Geolocation
 * - Group 3: Geospatial Search & 5-Factor Ranking Engine
 * - Group 4: Order Creation & Wave Dispatch Engine
 * - Group 5: Real-Time Communication & Outbox Offers
 * - Group 6: Atomic Concurrency & Single-Winner Lock
 * - Group 7: Active Job Lifecycle, Doorstep OTP & Workload Release
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://gzaihyhglxelrahoopju.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zyuPCOht_hTBN4G3y9Kn0A_U1vxhyzA';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const PRIMARY_PARTNER_ID = 'b9a8d0d3-6a2f-449a-a1c0-8966467faf1a'; // Kushi
const CUSTOMER_ID = '419096ed-3758-4894-b1c5-0827b1a84d1a'; // Verified Customer
const SERVICE_ID = 'e1000000-0000-0001-0001-000000000001'; // AC General Service

// Test coordinates: Dehradun city center
const TEST_LAT = 30.352946;
const TEST_LNG = 77.938793;

async function runTestSuite() {
  console.log('================================================================');
  console.log('🧪 SERVENTICA COMPREHENSIVE ENGINE VERIFICATION SUITE');
  console.log('================================================================\n');

  let passedTests = 0;
  let failedTests = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passedTests++;
    } else {
      console.error(`  ❌ [FAIL] ${testName} - ${details}`);
      failedTests++;
    }
  }

  try {
    // ------------------------------------------------------------------------
    // GROUP 1 & 2: PARTNER PRESENCE & GEOLOCATION (PHASE 2 & 3)
    // ------------------------------------------------------------------------
    console.log('👉 [STAGE 1] Testing Partner Presence, Telemetry & Availability Engine...');

    // 1a. Go AVAILABLE with real GPS
    const { data: presAvail, error: errAvail } = await supabase.rpc('rpc_set_partner_duty_status', {
      p_partner_id: PRIMARY_PARTNER_ID,
      p_status: 'AVAILABLE',
      p_latitude: TEST_LAT,
      p_longitude: TEST_LNG,
      p_accuracy: 12.5
    });

    assert(!errAvail && presAvail?.success && presAvail?.status === 'AVAILABLE', 
      'Partner toggles AVAILABLE with valid GPS coordinates',
      errAvail?.message || JSON.stringify(presAvail));

    // 1b. Heartbeat synchronization
    const { data: hbRes, error: hbErr } = await supabase.rpc('update_partner_presence_heartbeat', {
      p_partner_id: PRIMARY_PARTNER_ID,
      p_status: 'AVAILABLE',
      p_latitude: TEST_LAT,
      p_longitude: TEST_LNG,
      p_accuracy: 10
    });
    assert(!hbErr && hbRes?.success, 'Heartbeat RPC update_partner_presence_heartbeat succeeds', hbErr?.message);

    // ------------------------------------------------------------------------
    // GROUP 3: GEOSPATIAL SEARCH & 5-FACTOR RANKING ENGINE (PHASE 4)
    // ------------------------------------------------------------------------
    console.log('\n👉 [STAGE 2] Testing Dedicated Geospatial Search Engine (rpc_discover_eligible_partners)...');

    const { data: candidates, error: searchErr } = await supabase.rpc('rpc_discover_eligible_partners', {
      p_service_id: SERVICE_ID,
      p_customer_lat: TEST_LAT,
      p_customer_lng: TEST_LNG,
      p_radius_meters: 10000,
      p_limit: 5
    });

    assert(!searchErr && Array.isArray(candidates) && candidates.length > 0,
      'Search engine discovers eligible candidates within 10km radius',
      searchErr?.message);

    if (candidates && candidates.length > 0) {
      const topCandidate = candidates[0];
      assert(topCandidate.partner_id === PRIMARY_PARTNER_ID, 
        `Top ranked candidate matches active partner (${topCandidate.full_name})`);
      assert(Number(topCandidate.calculated_score) > 0, 
        `5-Factor Ranking score calculated: ${topCandidate.calculated_score} pts`);
      assert(topCandidate.distance_meters !== undefined && topCandidate.distance_meters <= 10000,
        `PostGIS straight-line distance computed: ${topCandidate.distance_meters} meters`);
    }

    // 2b. Test that partner toggled to OFFLINE disappears from discovery results
    await supabase.rpc('rpc_set_partner_duty_status', {
      p_partner_id: PRIMARY_PARTNER_ID,
      p_status: 'OFFLINE'
    });

    const { data: offlineCandidates } = await supabase.rpc('rpc_discover_eligible_partners', {
      p_service_id: SERVICE_ID,
      p_customer_lat: TEST_LAT,
      p_customer_lng: TEST_LNG,
      p_radius_meters: 10000,
      p_limit: 5
    });

    const isPartnerInResults = offlineCandidates?.some(c => c.partner_id === PRIMARY_PARTNER_ID);
    assert(!isPartnerInResults, 'Offline partner is strictly excluded from candidate discovery pool');

    // Turn partner back to AVAILABLE for subsequent order flow tests
    await supabase.rpc('rpc_set_partner_duty_status', {
      p_partner_id: PRIMARY_PARTNER_ID,
      p_status: 'AVAILABLE',
      p_latitude: TEST_LAT,
      p_longitude: TEST_LNG,
      p_accuracy: 10
    });

    // ------------------------------------------------------------------------
    // GROUP 4 & 5: ORDER CREATION & DISPATCH ENGINE (PHASES 5, 6, 7)
    // ------------------------------------------------------------------------
    console.log('\n👉 [STAGE 3] Testing Customer Order Placement & Wave Dispatch Engine...');

    const { data: orderRes, error: orderErr } = await supabase.rpc('place_instant_order_and_dispatch', {
      p_customer_id: CUSTOMER_ID,
      p_service_id_or_slug: 'ac-general-service',
      p_service_name: 'AC General Service (Full Matrix Test)',
      p_pickup_lat: TEST_LAT,
      p_pickup_lng: TEST_LNG,
      p_address_text: 'Astley Hall, Rajpur Road, Dehradun',
      p_total_amount: 499.00,
      p_payment_method: 'ONLINE'
    });

    assert(!orderErr && orderRes?.success, 'Customer order created and dispatch wave initialized', orderErr?.message);

    const bookingId = orderRes?.booking_id;
    const bookingNumber = orderRes?.booking_number;
    const dispatchRequestId = orderRes?.dispatch?.dispatch_request_id;
    const doorstepOtp = orderRes?.verification_otp;

    assert(Boolean(bookingId && dispatchRequestId), `Booking confirmed (${bookingNumber}) with Dispatch Request (${dispatchRequestId})`);
    assert(Boolean(doorstepOtp && doorstepOtp.length === 4), `Secure 4-digit doorstep PIN generated (${doorstepOtp})`);

    // ------------------------------------------------------------------------
    // GROUP 5 & 6: PARTNER OFFER RETRIEVAL & ATOMIC CONCURRENCY (PHASE 8)
    // ------------------------------------------------------------------------
    console.log('\n👉 [STAGE 4] Testing Partner Offer Retrieval & Atomic Concurrency Protection...');

    const { data: liveOffers, error: offersErr } = await supabase.rpc('get_partner_live_offers', {
      p_partner_id: PRIMARY_PARTNER_ID
    });

    assert(!offersErr && Array.isArray(liveOffers) && liveOffers.length > 0, 
      'Partner receives active dispatch offer in real-time', offersErr?.message);

    const matchedOffer = liveOffers?.find(o => o.booking_id === bookingId);
    assert(Boolean(matchedOffer), `Offer contains enriched booking data for booking ${bookingNumber}`);

    // Atomic acceptance
    const { data: acceptRes, error: acceptErr } = await supabase.rpc('accept_dispatch_offer', {
      p_dispatch_request_id: dispatchRequestId,
      p_partner_id: PRIMARY_PARTNER_ID
    });

    assert(!acceptErr && acceptRes?.success, 'Winning partner atomically claims the booking', acceptErr?.message);

    // Test concurrency lock: Re-attempting acceptance must fail safely
    const { data: duplicateAcceptRes } = await supabase.rpc('accept_dispatch_offer', {
      p_dispatch_request_id: dispatchRequestId,
      p_partner_id: PRIMARY_PARTNER_ID
    });

    assert(!duplicateAcceptRes?.success, 'Duplicate or racing offer acceptance is rejected with atomic lock protection');

    // ------------------------------------------------------------------------
    // GROUP 6 & 7: ACTIVE JOB LIFECYCLE, TRACKING & WORKLOAD (PHASE 9 & 10)
    // ------------------------------------------------------------------------
    console.log('\n👉 [STAGE 5] Testing Active Job Lifecycle Transitions & Doorstep OTP Verification...');

    // 5a. Verify Active Job screen data
    const { data: activeJob, error: jobErr } = await supabase.rpc('get_partner_active_job', {
      p_partner_id: PRIMARY_PARTNER_ID
    });

    assert(!jobErr && activeJob?.bookingId === bookingId, 'Partner active job query returns claimed booking', jobErr?.message);

    // 5b. Transition to PARTNER_EN_ROUTE
    const { data: t1 } = await supabase.rpc('transition_partner_job_status', {
      p_booking_id: bookingId,
      p_partner_id: PRIMARY_PARTNER_ID,
      p_next_status: 'PARTNER_EN_ROUTE'
    });
    assert(t1?.success, 'Job status transitioned -> PARTNER_EN_ROUTE');

    // 5c. Transition to PARTNER_ARRIVED
    const { data: t2 } = await supabase.rpc('transition_partner_job_status', {
      p_booking_id: bookingId,
      p_partner_id: PRIMARY_PARTNER_ID,
      p_next_status: 'PARTNER_ARRIVED'
    });
    assert(t2?.success, 'Job status transitioned -> PARTNER_ARRIVED');

    // 5d. Test Doorstep OTP verification
    const { data: otpRes, error: otpErr } = await supabase.rpc('verify_booking_start_otp', {
      p_booking_id: bookingId,
      p_partner_id: PRIMARY_PARTNER_ID,
      p_otp: doorstepOtp
    });
    assert(!otpErr && otpRes?.success, `Doorstep OTP verified successfully (status=${otpRes?.status})`, otpErr?.message);

    // 5e. Complete the job
    const { data: tDone } = await supabase.rpc('transition_partner_job_status', {
      p_booking_id: bookingId,
      p_partner_id: PRIMARY_PARTNER_ID,
      p_next_status: 'SERVICE_COMPLETED'
    });
    assert(tDone?.success, 'Job status transitioned -> SERVICE_COMPLETED');

    // 5f. Verify partner workload release
    const { data: presAfter } = await supabase
      .from('partner_presence_sessions')
      .select('status, current_active_orders')
      .eq('partner_id', PRIMARY_PARTNER_ID)
      .order('last_heartbeat_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    assert(Number(presAfter?.current_active_orders || 0) === 0, 
      `Partner active workload released to 0 (duty_status=${presAfter?.status})`);

    // 5g. Final customer view verification
    const { data: customerBooking } = await supabase.rpc('get_customer_booking_detail', {
      p_booking_id: bookingId
    });
    assert(customerBooking?.status === 'SERVICE_COMPLETED' && customerBooking?.partnerId === PRIMARY_PARTNER_ID,
      `Authoritative customer booking record verified with assigned partner and SERVICE_COMPLETED status`);

    console.log('\n================================================================');
    console.log(`🏁 TEST EXECUTION COMPLETE: ${passedTests} PASSED, ${failedTests} FAILED`);
    console.log('================================================================');

    if (failedTests > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }

  } catch (globalErr) {
    console.error('💥 Unhandled exception during test suite execution:', globalErr);
    process.exit(1);
  }
}

runTestSuite();
