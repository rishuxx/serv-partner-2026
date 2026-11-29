import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, CalendarDays, CheckCircle2, Clock3, WalletCards } from 'lucide-react-native';
import { usePartnerAuth } from '../context/AuthContext';
import { EarningsHubData, earningsService } from '../services/earnings.service';
import { ServenticaTokens } from '../theme/colors';
import { PartnerPayoutsHistoryScreen } from './PartnerPayoutsHistoryScreen';

type Period = 'TODAY' | 'WEEK';

const money = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function PartnerEarningsScreen() {
  const { profile } = usePartnerAuth();
  const [data, setData] = useState<EarningsHubData | null>(null);
  const [period, setPeriod] = useState<Period>('TODAY');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPayouts, setShowPayouts] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (!profile?.id) {
      setData(null);
      setError('Your partner profile is not available.');
      setLoading(false);
      return;
    }
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await earningsService.getEarningsHub(profile.id);
      setData(result);
      if (!result) setError('Earnings are temporarily unavailable. Pull down to try again.');
    } catch {
      setError('Unable to load earnings right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => {
    const initialLoad = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(initialLoad);
  }, [load]);

  if (showPayouts && data) {
    return <PartnerPayoutsHistoryScreen earningsData={data} onBack={() => setShowPayouts(false)} />;
  }

  const total = period === 'TODAY' ? data?.todayEarnings : data?.thisWeekEarnings;
  const payout = data?.latestPayout;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>My Earnings</Text>
        <Text style={styles.subtitle}>Amounts confirmed by Serventica</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      >
        <View style={styles.segment} accessibilityRole="tablist">
          {(['TODAY', 'WEEK'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected: period === value }}
              onPress={() => setPeriod(value)}
              style={[styles.segmentButton, period === value && styles.segmentButtonActive]}
            >
              <Text style={[styles.segmentText, period === value && styles.segmentTextActive]}>
                {value === 'TODAY' ? 'Today' : 'This week'}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={ServenticaTokens.colors.purplePrimary} />
            <Text style={styles.stateText}>Loading your earnings…</Text>
          </View>
        ) : error ? (
          <View style={styles.stateBox}>
            <AlertCircle size={32} color={ServenticaTokens.colors.warningAmber} />
            <Text style={styles.stateTitle}>Unable to load earnings</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.retryButton}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : data ? (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>{period === 'TODAY' ? "Today's earnings" : data.weekRangeFormatted}</Text>
              <Text selectable style={styles.amount}>{money(total ?? 0)}</Text>
              <Text style={styles.heroHint}>Final values may update after settlement reconciliation.</Text>
            </View>

            <View style={styles.metrics}>
              <View style={styles.metric}>
                <CheckCircle2 size={21} color={ServenticaTokens.colors.serviceGreen} />
                <Text selectable style={styles.metricValue}>{data.totalCompleted}</Text>
                <Text style={styles.metricLabel}>Completed jobs</Text>
              </View>
              <View style={styles.metric}>
                <CalendarDays size={21} color={ServenticaTokens.colors.purplePrimary} />
                <Text selectable style={styles.metricValue}>{money(data.thisWeekEarnings)}</Text>
                <Text style={styles.metricLabel}>This week</Text>
              </View>
            </View>

            <Text accessibilityRole="header" style={styles.sectionTitle}>Latest payout</Text>
            {payout ? (
              <Pressable accessibilityRole="button" onPress={() => setShowPayouts(true)} style={styles.payoutCard}>
                <View style={styles.payoutIcon}><WalletCards size={24} color={ServenticaTokens.colors.purplePrimary} /></View>
                <View style={styles.payoutInfo}>
                  <Text style={styles.payoutStatus}>{payout.payout_status.replaceAll('_', ' ')}</Text>
                  <Text selectable style={styles.payoutAmount}>{money(payout.net_payout_amount)}</Text>
                  <Text style={styles.payoutDate}>{payout.cycle_start_date} – {payout.cycle_end_date}</Text>
                </View>
              </Pressable>
            ) : (
              <View style={styles.emptyPayout}>
                <Clock3 size={22} color={ServenticaTokens.colors.textSecondary} />
                <View style={styles.payoutInfo}>
                  <Text style={styles.payoutStatus}>No payout record yet</Text>
                  <Text style={styles.payoutDate}>Confirmed settlements will appear here.</Text>
                </View>
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ServenticaTokens.colors.background },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, backgroundColor: ServenticaTokens.colors.surface },
  title: { fontFamily: 'Lexend_800ExtraBold', fontSize: 26, color: ServenticaTokens.colors.textPrimary },
  subtitle: { marginTop: 3, fontFamily: 'Lexend_400Regular', fontSize: 13, color: ServenticaTokens.colors.textSecondary },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  segment: { flexDirection: 'row', gap: 8, padding: 4, borderRadius: 14, backgroundColor: ServenticaTokens.colors.surfaceMuted },
  segmentButton: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  segmentButtonActive: { backgroundColor: ServenticaTokens.colors.surface },
  segmentText: { fontFamily: 'Lexend_600SemiBold', fontSize: 13, color: ServenticaTokens.colors.textSecondary },
  segmentTextActive: { color: ServenticaTokens.colors.purplePrimary },
  hero: { borderRadius: 20, padding: 22, backgroundColor: ServenticaTokens.colors.purpleDeep, gap: 6 },
  heroLabel: { fontFamily: 'Lexend_600SemiBold', fontSize: 13, color: '#DDD6FE' },
  amount: { fontFamily: 'Lexend_800ExtraBold', fontSize: 38, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  heroHint: { fontFamily: 'Lexend_400Regular', fontSize: 12, lineHeight: 17, color: '#C4B5FD' },
  metrics: { flexDirection: 'row', gap: 12 },
  metric: { flex: 1, minHeight: 124, borderRadius: 16, padding: 16, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle, gap: 5 },
  metricValue: { fontFamily: 'Lexend_800ExtraBold', fontSize: 19, color: ServenticaTokens.colors.textPrimary, fontVariant: ['tabular-nums'] },
  metricLabel: { fontFamily: 'Lexend_500Medium', fontSize: 12, color: ServenticaTokens.colors.textSecondary },
  sectionTitle: { fontFamily: 'Lexend_700Bold', fontSize: 18, color: ServenticaTokens.colors.textPrimary },
  payoutCard: { minHeight: 104, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  emptyPayout: { minHeight: 92, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: ServenticaTokens.colors.surfaceMuted },
  payoutIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purpleSubtle },
  payoutInfo: { flex: 1, gap: 3 },
  payoutStatus: { fontFamily: 'Lexend_700Bold', fontSize: 14, color: ServenticaTokens.colors.textPrimary, textTransform: 'capitalize' },
  payoutAmount: { fontFamily: 'Lexend_800ExtraBold', fontSize: 20, color: ServenticaTokens.colors.serviceGreen, fontVariant: ['tabular-nums'] },
  payoutDate: { fontFamily: 'Lexend_400Regular', fontSize: 12, color: ServenticaTokens.colors.textSecondary },
  stateBox: { minHeight: 260, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  stateTitle: { fontFamily: 'Lexend_700Bold', fontSize: 17, color: ServenticaTokens.colors.textPrimary, textAlign: 'center' },
  stateText: { fontFamily: 'Lexend_400Regular', fontSize: 13, lineHeight: 19, color: ServenticaTokens.colors.textSecondary, textAlign: 'center' },
  retryButton: { minHeight: 48, minWidth: 132, marginTop: 6, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purplePrimary },
  retryText: { fontFamily: 'Lexend_700Bold', fontSize: 14, color: '#FFFFFF' },
});
