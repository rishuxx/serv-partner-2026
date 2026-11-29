/**
 * SERVENTICA — Master End-to-End Automated Diagnostic & Verification Script
 * Tests: Order placement -> Dispatch scan -> Partner offer retrieval ->
 *        Atomic Acceptance -> Active Job Lifecycle Transitions -> Completion.
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://gzaihyhglxelrahoopju.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zyuPCOht_hTBN4G3y9Kn0A_U1vxhyzA';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const PARTNER_ID = 'b9a8d0d3-6a2f-449a-a1c0-8966467faf1a'; // MD. Zohaib Khab
const CUSTOMER_ID = '419096ed-3758-4894-b1c5-0827b1a84d1a'; // Verified Customer
const SERVICE_SLUG = 'ac-general-service'; // AC General Service

async function runTest() {
  console.log('================================================================');
  console.log('🚀 STARTING SERVENTICA END-TO-END AUTOMATED VERIFICATION');
  console.log(`Target Partner: MD. Zohaib Khab (${PARTNER_ID})`);
  console.log(`Target Customer: ${CUSTOMER_ID}`);
  console.log('================================================================\n');

  let testBookingId = null;
  let testBookingNumber = null;
  let testDispatchRequestId = null;
  let testVerificationOtp = null;

  // --------------------------------------------------------------------------
  // STEP 1: Verify & Sync Partner Presence (Heartbeat & Duty Status = AVAILABLE)
  // --------------------------------------------------------------------------
  console.log('👉 [STEP 1] Testing Partner Presence Heartbeat via update_partner_presence_heartbeat RPC...');
  try {
    const { data: hbRes, error: hbError } = await supabase.rpc('update_partner_presence_heartbeat', {
      p_partner_id: PARTNER_ID,
      p_status: 'AVAILABLE',
      p_latitude: 30.352946,
      p_longitude: 77.938793,
      p_accuracy: 10,
      p_heading: 0,
      p_speed: 0
    });

    if (hbError) {
      console.error('❌ [STEP 1 FAILED] Partner presence RPC error:', hbError.message);
      return;
    }

    if (!hbRes || !hbRes.success) {
      console.error('❌ [STEP 1 FAILED] RPC returned failure:', hbRes);
      return;
    }

    console.log(`✅ [STEP 1 PASSED] Partner is ONLINE: status=${hbRes.status}, session=${hbRes.session_id}`);
  } catch (err) {
    console.error('❌ [STEP 1 EXCEPTION]:', err);
    return;
  }

  // --------------------------------------------------------------------------
  // STEP 2: Customer Places Order & Launches Hyperlocal Wave Scan
  // --------------------------------------------------------------------------
  console.log('\n👉 [STEP 2] Placing Customer Order via place_instant_order_and_dispatch...');
  try {
    const startOrder = Date.now();
    const { data: orderRes, error: orderErr } = await supabase.rpc('place_instant_order_and_dispatch', {
      p_customer_id: CUSTOMER_ID,
      p_service_id_or_slug: SERVICE_SLUG,
      p_service_name: 'AC General Service (E2E Automated Test)',
      p_pickup_lat: 30.352946,
      p_pickup_lng: 77.938793,
      p_address_text: 'Dehradun Clock Tower, Rajpur Road',
      p_total_amount: 499.00,
      p_payment_method: 'ONLINE'
    });

    const elapsed = Date.now() - startOrder;

    if (orderErr) {
      console.error('❌ [STEP 2 FAILED] place_instant_order_and_dispatch RPC error:', orderErr.message);
      return;
    }

    if (!orderRes || !orderRes.success) {
      console.error('❌ [STEP 2 FAILED] place_instant_order_and_dispatch returned failure:', orderRes);
      return;
    }

    testBookingId = orderRes.booking_id;
    testBookingNumber = orderRes.booking_number;
    testDispatchRequestId = orderRes.dispatch?.dispatch_request_id;
    testVerificationOtp = orderRes.verification_otp;

    console.log(`✅ [STEP 2 PASSED] Order Dispatched (${elapsed}ms):`);
    console.log(`   Booking ID: ${testBookingId} (${testBookingNumber})`);
    console.log(`   Dispatch Request ID: ${testDispatchRequestId}`);
    console.log(`   Offered Candidates: ${orderRes.dispatch?.offered_candidates_count}`);
    console.log(`   Wave Number: ${orderRes.dispatch?.wave_number}`);
    console.log(`   Doorstep OTP: ${testVerificationOtp}`);
  } catch (err) {
    console.error('❌ [STEP 2 EXCEPTION]:', err);
    return;
  }

  // --------------------------------------------------------------------------
  // STEP 3: Retrieve Live Offers for Partner (get_partner_live_offers)
  // --------------------------------------------------------------------------
  console.log('\n👉 [STEP 3] Fetching Partner Live Offers via get_partner_live_offers...');
  try {
    const { data: offers, error: offersErr } = await supabase.rpc('get_partner_live_offers', {
      p_partner_id: PARTNER_ID
    });

    if (offersErr) {
      console.error('❌ [STEP 3 FAILED] get_partner_live_offers RPC error:', offersErr.message);
      return;
    }

    if (!Array.isArray(offers) || offers.length === 0) {
      console.error('❌ [STEP 3 FAILED] No live offers found for partner:', offers);
      return;
    }

    const matchedOffer = offers.find(o => o.booking_id === testBookingId);
    if (!matchedOffer) {
      console.error(`❌ [STEP 3 FAILED] Offers returned (${offers.length}), but test booking ${testBookingId} not found in list:`, offers);
      return;
    }

    console.log(`✅ [STEP 3 PASSED] Partner Received Offer:`);
    console.log(`   Offer ID: ${matchedOffer.id}`);
    console.log(`   Service: ${matchedOffer.booking?.service_name}`);
    console.log(`   Customer: ${matchedOffer.booking?.customer_name}`);
    console.log(`   Distance: ${matchedOffer.straight_line_distance_km} km`);
    console.log(`   ETA: ${matchedOffer.estimated_eta_minutes} mins`);
    console.log(`   Expires At: ${matchedOffer.expires_at}`);
  } catch (err) {
    console.error('❌ [STEP 3 EXCEPTION]:', err);
    return;
  }

  // --------------------------------------------------------------------------
  // STEP 4: Partner Atomically Accepts the Offer (accept_dispatch_offer)
  // --------------------------------------------------------------------------
  console.log('\n👉 [STEP 4] Testing Partner Offer Acceptance via accept_dispatch_offer...');
  try {
    const { data: acceptRes, error: acceptErr } = await supabase.rpc('accept_dispatch_offer', {
      p_dispatch_request_id: testDispatchRequestId,
      p_partner_id: PARTNER_ID
    });

    if (acceptErr) {
      console.error('❌ [STEP 4 FAILED] accept_dispatch_offer RPC error:', acceptErr.message);
      return;
    }

    if (!acceptRes || !acceptRes.success) {
      console.error('❌ [STEP 4 FAILED] accept_dispatch_offer returned failure:', acceptRes);
      return;
    }

    console.log(`✅ [STEP 4 PASSED] Offer accepted atomically!`);
    console.log(`   Assigned Booking ID: ${acceptRes.booking_id}`);
    console.log(`   Assigned Status: ${acceptRes.status}`);
  } catch (err) {
    console.error('❌ [STEP 4 EXCEPTION]:', err);
    return;
  }

  // --------------------------------------------------------------------------
  // STEP 5: Verify Active In-Progress Job Retrieval (get_partner_active_job)
  // --------------------------------------------------------------------------
  console.log('\n👉 [STEP 5] Testing Active Job Screen Data via get_partner_active_job...');
  try {
    const { data: activeJob, error: jobErr } = await supabase.rpc('get_partner_active_job', {
      p_partner_id: PARTNER_ID
    });

    if (jobErr) {
      console.error('❌ [STEP 5 FAILED] get_partner_active_job RPC error:', jobErr.message);
      return;
    }

    if (!activeJob || activeJob.bookingId !== testBookingId) {
      console.error('❌ [STEP 5 FAILED] Active job mismatch or null:', activeJob);
      return;
    }

    console.log(`✅ [STEP 5 PASSED] Active Job Screen Loaded:`);
    console.log(`   Booking Number: ${activeJob.bookingNumber}`);
    console.log(`   Customer: ${activeJob.customerName}`);
    console.log(`   Status: ${activeJob.status}`);
    console.log(`   Address: ${activeJob.addressSnippet}`);
  } catch (err) {
    console.error('❌ [STEP 5 EXCEPTION]:', err);
    return;
  }

  // --------------------------------------------------------------------------
  // STEP 6: Execute Full Job Lifecycle Transitions
  // --------------------------------------------------------------------------
  console.log('\n👉 [STEP 6] Executing Complete Job Lifecycle Transitions with Doorstep OTP...');
  try {
    // 6a. En route
    const { data: enRouteRes, error: enRouteErr } = await supabase.rpc('transition_partner_job_status', {
      p_booking_id: testBookingId,
      p_partner_id: PARTNER_ID,
      p_next_status: 'PARTNER_EN_ROUTE'
    });
    if (enRouteErr || !enRouteRes?.success) throw new Error(enRouteErr?.message || 'en route fail');
    console.log('   ✔ Transitioned -> PARTNER_EN_ROUTE');

    // 6b. Arrived
    const { data: arrivedRes, error: arrivedErr } = await supabase.rpc('transition_partner_job_status', {
      p_booking_id: testBookingId,
      p_partner_id: PARTNER_ID,
      p_next_status: 'PARTNER_ARRIVED'
    });
    if (arrivedErr || !arrivedRes?.success) throw new Error(arrivedErr?.message || 'arrived fail');
    console.log('   ✔ Transitioned -> PARTNER_ARRIVED');

    // 6c. Verify Doorstep OTP
    console.log(`   🔑 Verifying Doorstep PIN (${testVerificationOtp})...`);
    const { data: otpRes, error: otpErr } = await supabase.rpc('verify_booking_start_otp', {
      p_booking_id: testBookingId,
      p_partner_id: PARTNER_ID,
      p_otp: testVerificationOtp
    });
    if (otpErr || !otpRes?.success) {
      throw new Error(otpErr?.message || otpRes?.message || 'OTP verification failed');
    }
    console.log(`   ✔ Doorstep OTP Verified: status=${otpRes.status}`);

    // 6d. Complete service
    const { data: doneRes, error: doneErr } = await supabase.rpc('transition_partner_job_status', {
      p_booking_id: testBookingId,
      p_partner_id: PARTNER_ID,
      p_next_status: 'SERVICE_COMPLETED'
    });
    if (doneErr || !doneRes?.success) throw new Error(doneErr?.message || 'completed fail');
    console.log('   ✔ Transitioned -> SERVICE_COMPLETED');

    console.log('✅ [STEP 6 PASSED] All lifecycle states + Doorstep OTP verified successfully!');
  } catch (err) {
    console.error('❌ [STEP 6 EXCEPTION]:', err);
    return;
  }

  // --------------------------------------------------------------------------
  // STEP 7: Verify Customer Booking Final State
  // --------------------------------------------------------------------------
  console.log('\n👉 [STEP 7] Verifying Final Booking State in Customer Repository...');
  try {
    const { data: finalBooking, error: finalErr } = await supabase.rpc('get_customer_booking_detail', {
      p_booking_id: testBookingId
    });

    if (finalErr || !finalBooking) {
      console.error('❌ [STEP 7 FAILED] Error reading final booking via get_customer_booking_detail:', finalErr?.message);
      return;
    }

    if (finalBooking.status !== 'SERVICE_COMPLETED') {
      console.error(`❌ [STEP 7 FAILED] Expected SERVICE_COMPLETED, got: ${finalBooking.status}`);
      return;
    }

    if (finalBooking.partnerId !== PARTNER_ID) {
      console.error(`❌ [STEP 7 FAILED] Expected partner ${PARTNER_ID}, got: ${finalBooking.partnerId}`);
      return;
    }

    console.log(`✅ [STEP 7 PASSED] Final Customer Booking State Verified via get_customer_booking_detail:`);
    console.log(`   Booking Number: ${finalBooking.bookingNumber}`);
    console.log(`   Status: ${finalBooking.status}`);
    console.log(`   Partner ID: ${finalBooking.partnerId} (${finalBooking.partner?.name})`);
    console.log(`   Amount: ₹${finalBooking.payment?.total}`);
  } catch (err) {
    console.error('❌ [STEP 7 EXCEPTION]:', err);
    return;
  }

  console.log('\n================================================================');
  console.log('🎉 ALL 7 LIFECYCLE STAGES PASSED CLEANLY (100% SUCCESS)');
  console.log('Customer Order Placement -> Partner Dispatch -> Acceptance -> Active Tracking -> Completion');
  console.log('================================================================\n');
}

runTest();
