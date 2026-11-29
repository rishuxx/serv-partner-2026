const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://gzaihyhglxelrahoopju.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zyuPCOht_hTBN4G3y9Kn0A_U1vxhyzA';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const PARTNER_ID = 'b9a8d0d3-6a2f-449a-a1c0-8966467faf1a'; // MD. Zohaib Khab
const CUSTOMER_ID = '419096ed-3758-4894-b1c5-0827b1a84d1a'; // Purple Blue

async function triggerLiveOrder() {
  console.log('Sending live heartbeat for partner to be AVAILABLE...');
  await supabase.rpc('update_partner_presence_heartbeat', {
    p_partner_id: PARTNER_ID,
    p_status: 'AVAILABLE',
    p_latitude: 30.352946,
    p_longitude: 77.938793,
    p_accuracy: 10,
    p_heading: 0,
    p_speed: 0,
  });

  console.log('Placing instant customer order and triggering live dispatch wave...');
  const { data, error } = await supabase.rpc('place_instant_order_and_dispatch', {
    p_customer_id: CUSTOMER_ID,
    p_service_id_or_slug: 'ac-general-service',
    p_service_name: 'AC Master Service & Deep Clean',
    p_pickup_lat: 30.352946,
    p_pickup_lng: 77.938793,
    p_address_text: 'Astley Hall, Rajpur Road, Dehradun',
    p_total_amount: 599.0,
    p_payment_method: 'ONLINE',
  });

  if (error) {
    console.error('Error placing order:', error);
    return;
  }

  console.log('Order successfully placed and dispatched!');
  console.log('Booking ID:', data.booking_id);
  console.log('Booking Number:', data.booking_number);
  console.log('Dispatch Request ID:', data.dispatch?.dispatch_request_id);
  console.log('Candidates offered:', data.dispatch?.offered_candidates_count);
}

triggerLiveOrder();
