import { AppState, AppStateStatus } from 'react-native';
import { supabase } from './supabase';

export interface LiveDispatchOffer {
  id: string;
  dispatch_request_id: string;
  booking_id: string;
  partner_id: string;
  wave_number: number;
  status: 'OFFERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  estimated_eta_minutes: number;
  straight_line_distance_km: number;
  offered_at: string;
  expires_at: string;
  // Enriched booking details
  booking?: {
    id: string;
    booking_number: string;
    total_amount: number;
    scheduled_start_time: string;
    status: string;
    customer_name?: string;
    service_name?: string;
    address_snippet?: string;
  };
}

type OfferListener = (offers: LiveDispatchOffer[]) => void;

class DispatchService {
  private partnerId: string | null = null;
  private offers: LiveDispatchOffer[] = [];
  private listeners: Set<OfferListener> = new Set();
  private realtimeChannel: any = null;
  private pollTimer: any = null;
  private appStateSubscription: any = null;
  private fetchVersion = 0;
  private publishedVersion = 0;

  constructor() {
    this.setupAppStateListener();
  }

  private setupAppStateListener() {
    if (this.appStateSubscription) return;
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && this.partnerId) {
        this.fetchActiveOffers();
      }
    });
  }

  /**
   * Initialize dispatch service for a verified professional partner
   */
  initialize(partnerId: string) {
    if (this.partnerId === partnerId) return;
    this.destroy();
    this.partnerId = partnerId;
    this.setupAppStateListener();
    this.fetchActiveOffers();
    this.setupRealtimeSubscription();
    this.startPolling();
  }

  getPartnerId(): string | null {
    return this.partnerId;
  }

  private startPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
    // High-reliability fallback: poll active offers every 3 seconds
    this.pollTimer = setInterval(() => {
      if (AppState.currentState === 'active') void this.fetchActiveOffers();
    }, 3000);
  }

  /**
   * Subscribe to live offer updates
   */
  subscribe(listener: OfferListener) {
    this.listeners.add(listener);
    listener([...this.offers]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l([...this.offers]));
  }

  /**
   * Setup Realtime WebSocket with Dual Redundancy:
   * 1. Broadcast Channel on `partner:offers:<partnerId>` (offer notification)
   * 2. Postgres Changes Channel on `public.dispatch_offers` (WAL replication path)
   */
  private setupRealtimeSubscription() {
    if (this.realtimeChannel) {
      try {
        supabase.removeChannel(this.realtimeChannel);
      } catch (e) {
        // Safe fallback
      }
      this.realtimeChannel = null;
    }

    if (!this.partnerId) return;

    const channelName = `partner:offers:${this.partnerId}`;
    const channel = supabase.channel(channelName, {
      config: {
        broadcast: { self: false },
      },
    });

    channel
      // 1. Hot Path: Realtime Broadcast Event from database trigger
      .on(
        'broadcast',
        { event: 'OFFER_CREATED' },
        ({ payload }) => {
          if (payload?.partner_id === this.partnerId) void this.fetchActiveOffers();
        }
      )
      // 2. Fallback Path: Postgres WAL Changes
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'dispatch_offers',
          filter: `partner_id=eq.${this.partnerId}`,
        },
        () => { void this.fetchActiveOffers(); }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void this.fetchActiveOffers();
      });

    this.realtimeChannel = channel;
  }

  /**
   * Fetch currently active dispatch offers for this partner
   */
  async fetchActiveOffers(): Promise<LiveDispatchOffer[]> {
    const partnerId = this.partnerId;
    if (!partnerId) return [];
    const fetchVersion = ++this.fetchVersion;
    const publish = (offers: LiveDispatchOffer[]) => {
      if (this.partnerId === partnerId && this.publishedVersion < fetchVersion) {
        this.publishedVersion = fetchVersion;
        this.offers = offers.filter((offer) => Date.parse(offer.expires_at) > Date.now());
        this.notify();
      }
      return this.offers;
    };

    try {
      // 1. Direct High-Performance Server RPC (joins offers, booking, address in 1 query)
      const { data: rpcOffers, error: rpcError } = await supabase.rpc(
        'get_partner_live_offers',
        { p_partner_id: partnerId }
      );

      if (!rpcError && Array.isArray(rpcOffers)) {
        return publish(rpcOffers);
      }

      if (rpcError) {
        console.warn('[DispatchService] get_partner_live_offers RPC warning:', rpcError.message);
      }

      // 2. Client-side fallback if RPC is unavailable
      const now = new Date().toISOString();
      const { data: offersData, error } = await supabase
        .from('dispatch_offers')
        .select(`
          id,
          dispatch_request_id,
          partner_id,
          wave_number,
          status,
          estimated_eta_minutes,
          straight_line_distance_km,
          offered_at,
          expires_at
        `)
        .eq('partner_id', partnerId)
        .eq('status', 'OFFERED')
        .gt('expires_at', now)
        .order('offered_at', { ascending: false });

      if (error) {
        console.warn('Fetch offers error:', error.message);
        return [];
      }

      if (!offersData || offersData.length === 0) {
        return publish([]);
      }

      // Enrich with dispatch_request and booking details
      const enrichedOffers: LiveDispatchOffer[] = await Promise.all(
        offersData.map(async (offer: any) => {
          try {
            const { data: requestData } = await supabase
              .from('dispatch_requests')
              .select('booking_id, service_id, address_id')
              .eq('id', offer.dispatch_request_id)
              .maybeSingle();

            if (!requestData?.booking_id) {
              return { ...offer, booking_id: '' };
            }

            const [bookingRes, serviceRes, addressRes] = await Promise.all([
              supabase
                .from('bookings')
                .select('id, booking_number, total_amount, scheduled_start_time, status, customer_id')
                .eq('id', requestData.booking_id)
                .maybeSingle(),
              supabase
                .from('services')
                .select('name')
                .eq('id', requestData.service_id)
                .maybeSingle(),
              supabase
                .from('addresses')
                .select('address_line1, locality, city')
                .eq('id', requestData.address_id)
                .maybeSingle(),
            ]);

            const booking = bookingRes.data;
            const serviceName = serviceRes.data?.name || 'Instant Home Service';
            const address = addressRes.data
              ? `${addressRes.data.address_line1 || ''}, ${addressRes.data.locality || ''}, ${addressRes.data.city || ''}`
              : 'Customer Location';

            return {
              ...offer,
              booking_id: requestData.booking_id,
              booking: booking
                ? {
                    id: booking.id,
                    booking_number: booking.booking_number,
                    total_amount: booking.total_amount,
                    scheduled_start_time: booking.scheduled_start_time,
                    status: booking.status,
                    service_name: serviceName,
                    address_snippet: address,
                    customer_name: 'Verified Customer',
                  }
                : undefined,
            };
          } catch (enrichErr) {
            console.warn('Offer enrichment error:', enrichErr);
            return { ...offer, booking_id: '' };
          }
        })
      );

      return publish(enrichedOffers);
    } catch (err) {
      console.warn('Fetch active offers failed:', err);
      return [];
    }
  }

  private removeResolvedOffer(requestId: string) {
    this.publishedVersion = ++this.fetchVersion;
    this.offers = this.offers.filter((offer) => offer.dispatch_request_id !== requestId);
    this.notify();
  }

  async recordOfferDisplayed(offerId: string, wave: number): Promise<void> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const { error } = await supabase.rpc('record_dispatch_offer_displayed', {
      p_offer_id: offerId,
      p_wave_number: wave,
    });
    if (error) console.warn('[Dispatch] Display receipt could not sync:', error.message);
  }

  /**
   * Atomically accept an incoming dispatch offer
   */
  async acceptOffer(
    dispatchRequestId: string
  ): Promise<{ success: boolean; bookingId?: string; error?: string }> {
    if (!this.partnerId) {
      return { success: false, error: 'Partner not initialized' };
    }

    try {
      const { data, error } = await supabase.rpc('accept_dispatch_offer', {
        p_dispatch_request_id: dispatchRequestId,
        p_partner_id: this.partnerId,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data?.success) {
        this.removeResolvedOffer(dispatchRequestId);
        void this.fetchActiveOffers();
        return { success: true, bookingId: data.booking_id };
      }

      return {
        success: false,
        error: data?.message || data?.error || 'Failed to accept offer',
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Reject an incoming dispatch offer
   */
  async rejectOffer(
    dispatchRequestId: string,
    reason: string = 'DECLINED_BY_PARTNER'
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.partnerId) {
      return { success: false, error: 'Partner not initialized' };
    }

    try {
      const { data, error } = await supabase.rpc('reject_dispatch_offer', {
        p_dispatch_request_id: dispatchRequestId,
        p_partner_id: this.partnerId,
        p_reason: reason,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data?.success) this.removeResolvedOffer(dispatchRequestId);
      void this.fetchActiveOffers();
      return { success: data?.success === true, error: data?.message ?? data?.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Transition job status along the state machine:
   * PARTNER_ACCEPTED -> PARTNER_EN_ROUTE -> PARTNER_ARRIVED -> SERVICE_STARTED -> SERVICE_COMPLETED
   */
  async transitionJobStatus(
    bookingId: string,
    nextStatus: string,
    metadata: Record<string, any> = {}
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.partnerId) {
      return { success: false, error: 'Partner not initialized' };
    }

    try {
      const { data, error } = await supabase.rpc('transition_partner_job_status', {
        p_booking_id: bookingId,
        p_partner_id: this.partnerId,
        p_next_status: nextStatus,
        p_metadata: metadata,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: data?.success ?? true, error: data?.message };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Authoritative Doorstep OTP Verification
   * Validates the 4-digit code provided by the customer at the doorstep.
   * Atomically transitions status to SERVICE_STARTED upon match.
   */
  async verifyDoorstepOtp(
    bookingId: string,
    otp: string
  ): Promise<{ success: boolean; error?: string; message?: string; attemptsLeft?: number }> {
    if (!this.partnerId) {
      return { success: false, error: 'Partner not initialized' };
    }

    try {
      const { data, error } = await supabase.rpc('verify_booking_start_otp', {
        p_booking_id: bookingId,
        p_partner_id: this.partnerId,
        p_otp: otp.trim(),
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data?.success) {
        return {
          success: false,
          error: data?.error || 'INVALID_OTP',
          message: data?.message || 'Incorrect 4-digit code. Please check with customer.',
          attemptsLeft: data?.attempts_left,
        };
      }

      return {
        success: true,
        message: data?.message || 'Doorstep code verified successfully.',
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'Verification network error' };
    }
  }


  /**
   * Cancel an assigned partner job
   */
  async cancelJob(
    bookingId: string,
    reason: string = 'CANCELLED_BY_PARTNER'
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.partnerId) {
      return { success: false, error: 'Partner not initialized' };
    }

    try {
      const { data, error } = await supabase.rpc('cancel_partner_job', {
        p_booking_id: bookingId,
        p_partner_id: this.partnerId,
        p_reason: reason,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: data?.success ?? true, error: data?.message };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Fetch currently active in-progress job for this partner (if any)
   */
  async getActiveAssignedJob(): Promise<any | null> {
    if (!this.partnerId) return null;

    try {
      // 1. Direct Server RPC (instant single query)
      const { data: rpcJob, error: rpcError } = await supabase.rpc(
        'get_partner_active_job',
        { p_partner_id: this.partnerId }
      );

      if (!rpcError && rpcJob && rpcJob.bookingId) {
        let lat =
          rpcJob.latitude != null
            ? Number(rpcJob.latitude)
            : rpcJob.address?.latitude != null
            ? Number(rpcJob.address.latitude)
            : undefined;
        let lng =
          rpcJob.longitude != null
            ? Number(rpcJob.longitude)
            : rpcJob.address?.longitude != null
            ? Number(rpcJob.address.longitude)
            : undefined;

        // If coordinates were not attached to the address row, check dispatch_requests
        if ((lat == null || lng == null) && rpcJob.bookingId) {
          try {
            const { data: dReq } = await supabase
              .from('dispatch_requests')
              .select('pickup_latitude, pickup_longitude')
              .eq('booking_id', rpcJob.bookingId)
              .maybeSingle();

            if (dReq?.pickup_latitude != null && dReq?.pickup_longitude != null) {
              lat = Number(dReq.pickup_latitude);
              lng = Number(dReq.pickup_longitude);
            }
          } catch (e) {}
        }

        return {
          ...rpcJob,
          latitude: lat,
          longitude: lng,
          addressSnippet:
            rpcJob.addressSnippet ||
            rpcJob.address?.formattedAddress ||
            rpcJob.address?.addressLine1 ||
            'Customer Location',
        };
      }

      // 2. Client-side fallback query
      const { data: booking, error } = await supabase
        .from('bookings')
        .select(`
          id,
          booking_number,
          total_amount,
          scheduled_start_time,
          status,
          address_id,
          customer_id
        `)
        .eq('partner_id', this.partnerId)
        .in('status', [
          'PARTNER_ACCEPTED',
          'PARTNER_EN_ROUTE',
          'PARTNER_ARRIVED',
          'SERVICE_STARTED',
        ])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !booking) return null;

      // Enrich with address & first service item
      const [addrRes, itemRes] = await Promise.all([
        supabase
          .from('addresses')
          .select('address_line1, locality, city, latitude, longitude')
          .eq('id', booking.address_id)
          .maybeSingle(),
        supabase
          .from('booking_items')
          .select('service_id')
          .eq('booking_id', booking.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      let serviceName = 'Helping Hand';
      if (itemRes.data?.service_id) {
        const sid = itemRes.data.service_id;
        if (sid === 'e1000000-0000-0000-0001-000000000001') {
          serviceName = 'Helping Hand';
        } else if (sid === 'e1000000-0000-0000-0001-000000000002') {
          serviceName = 'Road Help';
        } else if (sid === 'e1000000-0000-0000-0001-000000000003') {
          serviceName = 'Express Laundry';
        } else if (sid === 'e1000000-0000-0000-0001-000000000004') {
          serviceName = 'Pack & Move Help';
        } else {
          const { data: srv } = await supabase
            .from('services')
            .select('name')
            .eq('id', sid)
            .maybeSingle();
          if (srv?.name) serviceName = srv.name;
        }
      }

      const addressSnippet = addrRes.data
        ? `${addrRes.data.address_line1 || ''}, ${addrRes.data.locality || ''}, ${addrRes.data.city || ''}`
        : 'Customer Location';

      return {
        bookingId: booking.id,
        bookingNumber: booking.booking_number,
        serviceName,
        customerName: 'Verified Customer',
        addressSnippet,
        latitude: addrRes.data?.latitude ? Number(addrRes.data.latitude) : undefined,
        longitude: addrRes.data?.longitude ? Number(addrRes.data.longitude) : undefined,
        totalAmount: Number(booking.total_amount),
        status: booking.status,
      };
    } catch (err) {
      console.warn('getActiveAssignedJob error:', err);
      return null;
    }
  }

  /**
   * Unsubscribe and cleanup
   */
  destroy() {
    this.partnerId = null;
    this.publishedVersion = ++this.fetchVersion;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.realtimeChannel) {
      try {
        supabase.removeChannel(this.realtimeChannel);
      } catch (e) {}
      this.realtimeChannel = null;
    }
    this.offers = [];
    this.notify();
  }
}

export const dispatchService = new DispatchService();
