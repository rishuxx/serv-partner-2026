import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import {
  ArrowLeft,
  HelpCircle,
  Calendar,
  ChevronDown,
  ShoppingBag,
  Clock,
  Gift,
  CheckCircle2,
  Building,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react-native';
import { ServenticaTokens } from '../theme/colors';
import { EarningsHubData } from '../services/earnings.service';

interface Props {
  earningsData: EarningsHubData;
  onBack: () => void;
}

export const PartnerPayoutsHistoryScreen: React.FC<Props> = ({ earningsData, onBack }) => {
  const hasPayout = Boolean(earningsData.latestPayout);
  const payout = earningsData.latestPayout || {
    gross_earnings: earningsData.thisWeekEarnings || 0,
    order_earnings: earningsData.thisWeekEarnings || 0,
    daily_incentives: 0,
    tips_amount: 0,
    bonuses_amount: 0,
    deductions_amount: 0,
    net_payout_amount: earningsData.thisWeekEarnings || 0,
    utr_reference_number: 'PENDING_CYCLE',
    credited_at: undefined,
  };

  const [selectedWeek, setSelectedWeek] = useState(
    hasPayout
      ? `Week ${earningsData.latestPayout?.week_number} (${earningsData.weekRangeFormatted})`
      : `Current Cycle (${earningsData.weekRangeFormatted})`
  );
  const [showWeekSelector, setShowWeekSelector] = useState(false);

  const WEEKS_LIST = hasPayout
    ? [
        {
          id: `W${earningsData.latestPayout?.week_number}`,
          label: `Week ${earningsData.latestPayout?.week_number} (${earningsData.weekRangeFormatted})`,
          tag: 'Settled',
          amount: `₹${Number(earningsData.latestPayout?.net_payout_amount || 0).toLocaleString('en-IN')}`,
        },
      ]
    : [
        {
          id: 'CURRENT',
          label: `Current Cycle (${earningsData.weekRangeFormatted})`,
          tag: 'In Progress',
          amount: `₹${Number(earningsData.thisWeekEarnings || 0).toLocaleString('en-IN')}`,
        },
      ];

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.headerLeft} onPress={onBack} activeOpacity={0.7}>
          <ArrowLeft size={22} color="#0F172A" />
          <Text style={styles.headerTitle}>Payouts History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.helpButton}
          onPress={() => Alert.alert('Payout Help', 'Weekly settlement takes place every Wednesday by 10:00 AM via IMPS directly into your primary bank account.')}
          activeOpacity={0.7}
        >
          <HelpCircle size={18} color="#475569" />
          <Text style={styles.helpText}>Help</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Wednesday Auto Settlement Banner (1:1 with Zepto screenshot) */}
        <View style={styles.settlementBanner}>
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerText}>
              All payouts will be automatically settled to your bank account{' '}
              <Text style={{ fontFamily: 'Lexend_700Bold' }}>every week on Wednesday.</Text>
            </Text>
          </View>
          <View style={styles.calendarIconContainer}>
            <Calendar size={32} color="#EF4444" />
          </View>
        </View>

        {/* Week Selector Dropdown Button */}
        <TouchableOpacity
          style={styles.weekDropdownCard}
          onPress={() => setShowWeekSelector(!showWeekSelector)}
          activeOpacity={0.8}
        >
          <View style={styles.weekDropdownLeft}>
            <Text style={styles.weekTitle}>{hasPayout ? `Week ${earningsData.latestPayout?.week_number}` : 'Current Week'}</Text>
            <View style={styles.lastWeekBadge}>
              <Text style={styles.lastWeekBadgeText}>{hasPayout ? 'Settled' : 'In Progress'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.weekDateSub}>{earningsData.weekRangeFormatted}</Text>
            <ChevronDown size={18} color="#64748B" style={{ marginLeft: 6 }} />
          </View>
        </TouchableOpacity>

        {/* Week Picker Dropdown List */}
        {showWeekSelector && (
          <View style={styles.weekPickerMenu}>
            {WEEKS_LIST.map((w) => (
              <TouchableOpacity
                key={w.id}
                style={[
                  styles.weekPickerItem,
                  selectedWeek === w.label && styles.weekPickerItemActive,
                ]}
                onPress={() => {
                  setSelectedWeek(w.label);
                  setShowWeekSelector(false);
                }}
              >
                <View>
                  <Text style={styles.pickerItemLabel}>{w.label}</Text>
                  <Text style={styles.pickerItemTag}>{w.tag}</Text>
                </View>
                <Text style={styles.pickerItemAmount}>{w.amount}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Payout Hero Credited Card (1:1 with Zepto screenshot) */}
        <View style={styles.creditedCard}>
          <View style={styles.creditedTopRow}>
            <View style={styles.creditedLeft}>
              <Text style={styles.creditedLabel}>We’ve credited</Text>
              <Text style={styles.creditedAmount}>
                ₹{Number(payout.net_payout_amount).toLocaleString('en-IN')}
              </Text>
              <Text style={styles.creditedSub}>to your account 🎉</Text>
            </View>

            {/* Hand Holding Coin Graphic representation */}
            <View style={styles.coinGraphicContainer}>
              <View style={styles.coinCircle}>
                <Text style={styles.coinSign}>₹</Text>
              </View>
            </View>
          </View>

          {/* Green Status Ribbon Bar */}
          <View style={styles.statusRibbon}>
            <Text style={styles.statusRibbonText}>
              🤑 Credited on 11 Oct 2026, 08:23 am
            </Text>
          </View>
        </View>

        {/* Payout Breakdown Section */}
        <Text style={styles.sectionHeading}>Payout Breakdown</Text>

        <View style={styles.breakdownCard}>
          {/* Order Earnings */}
          <View style={styles.breakdownRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#F1F5F9' }]}>
                <ShoppingBag size={18} color="#334155" />
              </View>
              <View>
                <Text style={styles.itemTitle}>Order Earnings</Text>
                <Text style={styles.itemSub}>{earningsData.totalCompleted} completed {earningsData.totalCompleted === 1 ? 'trip' : 'trips'}</Text>
              </View>
            </View>
            <Text style={styles.itemAmount}>
              ₹{Number(payout.order_earnings).toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Daily Incentive */}
          <View style={styles.breakdownRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}>
                <Clock size={18} color="#D97706" />
              </View>
              <View>
                <Text style={styles.itemTitle}>Daily Incentive</Text>
                <Text style={styles.itemSub}>Shift target bonuses</Text>
              </View>
            </View>
            <Text style={styles.itemAmount}>
              ₹{Number(payout.daily_incentives).toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Customer Tips & Bonuses */}
          <View style={styles.breakdownRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
                <Gift size={18} color="#4F46E5" />
              </View>
              <View>
                <Text style={styles.itemTitle}>Tips & Surge Bonuses</Text>
                <Text style={styles.itemSub}>100% direct customer tips</Text>
              </View>
            </View>
            <Text style={styles.itemAmount}>
              ₹{(Number(payout.tips_amount) + Number(payout.bonuses_amount)).toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.rowDivider} />

          {/* TDS / Government Deductions */}
          <View style={styles.breakdownRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
                <TrendingDown size={18} color="#DC2626" />
              </View>
              <View>
                <Text style={styles.itemTitle}>TDS Tax Deduction (1%)</Text>
                <Text style={styles.itemSub}>Section 194C / 194O tax credit</Text>
              </View>
            </View>
            <Text style={[styles.itemAmount, { color: '#DC2626' }]}>
              -₹{Number(payout.deductions_amount).toLocaleString('en-IN')}
            </Text>
          </View>

          {/* Total Net Settlement Summary Row */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Net Transferred</Text>
            <Text style={styles.totalValue}>
              ₹{Number(payout.net_payout_amount).toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Bank & UTR Reference Details */}
        <View style={styles.bankCard}>
          <View style={styles.bankHeaderRow}>
            <Building size={18} color="#0D8320" style={{ marginRight: 8 }} />
            <Text style={styles.bankHeaderTitle}>Settlement Bank Account</Text>
            <CheckCircle2 size={16} color="#0D8320" style={{ marginLeft: 'auto' }} />
          </View>

          <View style={styles.bankDetailItem}>
            <Text style={styles.bankDetailLabel}>Bank Name:</Text>
            <Text style={styles.bankDetailValue}>HDFC Bank (Indiranagar Branch)</Text>
          </View>

          <View style={styles.bankDetailItem}>
            <Text style={styles.bankDetailLabel}>Account Number:</Text>
            <Text style={styles.bankDetailValue}>•••• •••• 9284</Text>
          </View>

          <View style={styles.bankDetailItem}>
            <Text style={styles.bankDetailLabel}>IMPS / UTR Reference:</Text>
            <Text style={styles.bankDetailValue}>{payout.utr_reference_number}</Text>
          </View>
        </View>

        {/* Security Note */}
        <View style={styles.securityNote}>
          <ShieldCheck size={16} color="#64748B" style={{ marginRight: 6 }} />
          <Text style={styles.securityText}>
            Payouts are verified via NPCI IMPS direct bank settlement.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 18,
    color: '#0F172A',
    marginLeft: 12,
  },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  helpText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#475569',
    marginLeft: 4,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  settlementBanner: {
    backgroundColor: '#263445',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  bannerTextContainer: {
    flex: 1,
    paddingRight: 12,
  },
  bannerText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#FFFFFF',
    lineHeight: 19,
  },
  calendarIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#394B5E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDropdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  weekDropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#0F172A',
    marginRight: 8,
  },
  lastWeekBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  lastWeekBadgeText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: '#7E22CE',
  },
  weekDateSub: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#64748B',
  },
  weekPickerMenu: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    overflow: 'hidden',
  },
  weekPickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  weekPickerItemActive: {
    backgroundColor: '#F8FAFC',
  },
  pickerItemLabel: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  pickerItemTag: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  pickerItemAmount: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: '#0D8320',
  },
  creditedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  creditedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  creditedLeft: {
    flex: 1,
  },
  creditedLabel: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 14,
    color: '#64748B',
  },
  creditedAmount: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 32,
    color: '#E11D48',
    marginVertical: 4,
  },
  creditedSub: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#1E293B',
  },
  coinGraphicContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FDE68A',
  },
  coinCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinSign: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 22,
    color: '#FFFFFF',
  },
  statusRibbon: {
    backgroundColor: '#0D8320',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRibbonText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  sectionHeading: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 17,
    color: '#0F172A',
    marginBottom: 12,
  },
  breakdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 18,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemTitle: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#1E293B',
  },
  itemSub: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  itemAmount: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#0F172A',
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: '#E2E8F0',
  },
  totalLabel: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#0F172A',
  },
  totalValue: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 18,
    color: '#0D8320',
  },
  bankCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 16,
  },
  bankHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bankHeaderTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: '#0F172A',
  },
  bankDetailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  bankDetailLabel: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  bankDetailValue: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 12,
    color: '#1E293B',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  securityText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
});
