import { supabase } from './supabase';

export interface EarningsHubData {
  thisWeekEarnings: number;
  lastWeekEarnings: number;
  todayEarnings: number;
  growthPercentage: number;
  weekRangeFormatted: string;
  totalCompleted: number;
  totalCancelled: number;
  dailyBreakdown: { day: string; amount: number }[];
  latestPayout?: {
    id: string;
    week_number: number;
    year: number;
    cycle_start_date: string;
    cycle_end_date: string;
    gross_earnings: number;
    order_earnings: number;
    daily_incentives: number;
    tips_amount: number;
    bonuses_amount: number;
    deductions_amount: number;
    net_payout_amount: number;
    payout_status: string;
    utr_reference_number?: string;
    credited_at?: string;
  };
}

export interface TaskAssignmentItem {
  id: string;
  orderNumber: string;
  serviceTitle: string;
  customerName: string;
  customerPhone?: string;
  customerAddress: string;
  totalDistanceKm: number;
  status: 'COMPLETED' | 'CANCELLED' | 'ACCEPTED' | 'EN_ROUTE';
  totalPartnerPayout: number;
  ratingGiven?: number;
  customerReview?: string;
  acceptedAt: string;
  completedAt?: string;
  cancellationReason?: string;
  compensationAmount?: number;
}

export interface RateCardInfo {
  basePay: number;
  perKmRate: number;
  nightSurgeMultiplier: number;
  rainSurgeBonus: number;
  doorstepBonus: number;
  weeklyTargetMilestone: number;
  milestoneBonusAmount: number;
}

class EarningsService {
  /**
   * Fetch Real partner earnings and order counts strictly from database
   */
  async getEarningsHub(partnerId: string): Promise<EarningsHubData | null> {
    try {
      // 1. Fetch real order assignments for this partner
      const { data: assignments } = await supabase
        .from('partner_order_assignments')
        .select('*')
        .eq('partner_id', partnerId);

      // 2. Fetch real earnings ledger entries for this partner
      const { data: ledger } = await supabase
        .from('partner_earnings_ledger')
        .select('*')
        .eq('partner_id', partnerId);

      // 3. Fetch real weekly payouts
      const { data: payouts } = await supabase
        .from('partner_weekly_payouts')
        .select('*')
        .eq('partner_id', partnerId)
        .order('year', { ascending: false })
        .order('week_number', { ascending: false })
        .limit(1);

      const allAssignments = assignments || [];
      const allLedger = ledger || [];

      const completedOrders = allAssignments.filter((a) => a.status === 'COMPLETED');
      const cancelledOrders = allAssignments.filter((a) => a.status === 'CANCELLED');

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      // Start of current week (Monday)
      const dayOfWeek = now.getDay();
      const distanceToMon = (dayOfWeek + 6) % 7;
      const startOfThisWeek = new Date(startOfToday);
      startOfThisWeek.setDate(startOfThisWeek.getDate() - distanceToMon);

      const endOfThisWeek = new Date(startOfThisWeek);
      endOfThisWeek.setDate(endOfThisWeek.getDate() + 6);
      endOfThisWeek.setHours(23, 59, 59, 999);

      const startOfLastWeek = new Date(startOfThisWeek);
      startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
      const endOfLastWeek = new Date(startOfThisWeek);
      endOfLastWeek.setDate(endOfLastWeek.getDate() - 1);
      endOfLastWeek.setHours(23, 59, 59, 999);

      // Today's confirmed earnings
      const todayEarnings =
        allLedger
          .filter((l) => new Date(l.created_at) >= startOfToday)
          .reduce((sum, l) => sum + Number(l.amount || 0), 0) +
        completedOrders
          .filter((o) => {
            const d = new Date(o.completed_at || o.accepted_at);
            return d >= startOfToday;
          })
          .reduce((sum, o) => sum + Number(o.total_partner_payout || 0), 0);

      // This week's confirmed earnings
      const thisWeekEarnings =
        allLedger
          .filter((l) => {
            const d = new Date(l.created_at);
            return d >= startOfThisWeek && d <= endOfThisWeek;
          })
          .reduce((sum, l) => sum + Number(l.amount || 0), 0) +
        completedOrders
          .filter((o) => {
            const d = new Date(o.completed_at || o.accepted_at);
            return d >= startOfThisWeek && d <= endOfThisWeek;
          })
          .reduce((sum, o) => sum + Number(o.total_partner_payout || 0), 0);

      // Last week's earnings
      const lastWeekEarnings =
        allLedger
          .filter((l) => {
            const d = new Date(l.created_at);
            return d >= startOfLastWeek && d <= endOfLastWeek;
          })
          .reduce((sum, l) => sum + Number(l.amount || 0), 0) +
        completedOrders
          .filter((o) => {
            const d = new Date(o.completed_at || o.accepted_at);
            return d >= startOfLastWeek && d <= endOfLastWeek;
          })
          .reduce((sum, o) => sum + Number(o.total_partner_payout || 0), 0);

      // Daily Breakdown for current week (Mon..Sun)
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const dailyBreakdown = days.map((dayName, idx) => {
        const dayDate = new Date(startOfThisWeek);
        dayDate.setDate(dayDate.getDate() + idx);
        const dayStart = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate());
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);

        const dayAmt =
          allLedger
            .filter((l) => {
              const d = new Date(l.created_at);
              return d >= dayStart && d <= dayEnd;
            })
            .reduce((sum, l) => sum + Number(l.amount || 0), 0) +
          completedOrders
            .filter((o) => {
              const d = new Date(o.completed_at || o.accepted_at);
              return d >= dayStart && d <= dayEnd;
            })
            .reduce((sum, o) => sum + Number(o.total_partner_payout || 0), 0);

        return { day: dayName, amount: Math.round(dayAmt) };
      });

      const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
      ];
      const weekRangeFormatted = `${startOfThisWeek.getDate()} ${monthNames[startOfThisWeek.getMonth()]} - ${endOfThisWeek.getDate()} ${monthNames[endOfThisWeek.getMonth()]}`;

      const growthPercentage =
        lastWeekEarnings > 0
          ? Math.round(((thisWeekEarnings - lastWeekEarnings) / lastWeekEarnings) * 1000) / 10
          : 0;

      return {
        thisWeekEarnings,
        lastWeekEarnings,
        todayEarnings,
        growthPercentage,
        weekRangeFormatted,
        totalCompleted: completedOrders.length,
        totalCancelled: cancelledOrders.length,
        dailyBreakdown,
        latestPayout: payouts && payouts.length > 0 ? payouts[0] : undefined,
      };
    } catch (e) {
      console.warn('Error computing real earnings hub:', e);
      return {
        thisWeekEarnings: 0,
        lastWeekEarnings: 0,
        todayEarnings: 0,
        growthPercentage: 0,
        weekRangeFormatted: 'This Week',
        totalCompleted: 0,
        totalCancelled: 0,
        dailyBreakdown: [
          { day: 'Mon', amount: 0 },
          { day: 'Tue', amount: 0 },
          { day: 'Wed', amount: 0 },
          { day: 'Thu', amount: 0 },
          { day: 'Fri', amount: 0 },
          { day: 'Sat', amount: 0 },
          { day: 'Sun', amount: 0 },
        ],
      };
    }
  }

  /**
   * Fetch Task & Order History with completed and cancelled orders
   */
  async getTaskHistory(partnerId: string, filter: 'ALL' | 'COMPLETED' | 'CANCELLED' = 'ALL'): Promise<TaskAssignmentItem[]> {
    try {
      let query = supabase
        .from('partner_order_assignments')
        .select(`
          id,
          order_number,
          service_title,
          customer_name,
          customer_phone,
          customer_address,
          total_distance_km,
          status,
          total_partner_payout,
          rating_given_by_customer,
          customer_review,
          accepted_at,
          completed_at
        `)
        .eq('partner_id', partnerId)
        .order('accepted_at', { ascending: false });

      if (filter !== 'ALL') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data.map((item: any) => ({
          id: item.id,
          orderNumber: item.order_number,
          serviceTitle: item.service_title,
          customerName: item.customer_name || 'Customer',
          customerPhone: item.customer_phone,
          customerAddress: item.customer_address || 'Customer Location',
          totalDistanceKm: Number(item.total_distance_km || 2.5),
          status: item.status,
          totalPartnerPayout: Number(item.total_partner_payout || 0),
          ratingGiven: item.rating_given_by_customer ? Number(item.rating_given_by_customer) : undefined,
          customerReview: item.customer_review,
          acceptedAt: item.accepted_at,
          completedAt: item.completed_at,
        }));
      }
    } catch (e) {
      console.warn('Error fetching task history from DB:', e);
    }

    return [];
  }

  /**
   * Get Standard Rate Card
   */
  getRateCard(): RateCardInfo {
    return {
      basePay: 40,
      perKmRate: 14,
      nightSurgeMultiplier: 1.25,
      rainSurgeBonus: 60,
      doorstepBonus: 25,
      weeklyTargetMilestone: 35,
      milestoneBonusAmount: 1200,
    };
  }
}

export const earningsService = new EarningsService();
