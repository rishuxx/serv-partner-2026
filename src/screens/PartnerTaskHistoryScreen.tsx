import React, { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, CalendarClock, CheckCircle2, MapPin, XCircle } from 'lucide-react-native';
import { usePartnerAuth } from '../context/AuthContext';
import { earningsService, TaskAssignmentItem } from '../services/earnings.service';
import { ServenticaTokens } from '../theme/colors';

type Filter = 'ALL' | 'COMPLETED' | 'CANCELLED';
const filters: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const money = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const JobRow = memo(function JobRow({ item }: { item: TaskAssignmentItem }) {
  const completed = item.status === 'COMPLETED';
  return (
    <View style={styles.card} accessible accessibilityLabel={`${item.serviceTitle}, ${item.status}`}>
      <View style={styles.cardTop}>
        <Text selectable style={styles.orderNumber}>{item.orderNumber}</Text>
        <View style={[styles.statusBadge, completed ? styles.completedBadge : styles.cancelledBadge]}>
          {completed ? <CheckCircle2 size={14} color="#166534" /> : <XCircle size={14} color="#991B1B" />}
          <Text style={[styles.statusText, completed ? styles.completedText : styles.cancelledText]}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.service}>{item.serviceTitle}</Text>
      <View style={styles.detailRow}>
        <CalendarClock size={16} color={ServenticaTokens.colors.textSecondary} />
        <Text style={styles.detail}>{new Date(item.completedAt ?? item.acceptedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Text>
      </View>
      <View style={styles.detailRow}>
        <MapPin size={16} color={ServenticaTokens.colors.textSecondary} />
        <Text style={styles.detail} numberOfLines={2}>{item.customerAddress}</Text>
      </View>
      {item.cancellationReason ? <Text style={styles.reason}>{item.cancellationReason}</Text> : null}
      <View style={styles.footer}>
        <Text style={styles.footerLabel}>{completed ? 'Confirmed earnings' : 'Recorded payout'}</Text>
        <Text selectable style={styles.amount}>{money(item.totalPartnerPayout)}</Text>
      </View>
    </View>
  );
});

export function PartnerTaskHistoryScreen() {
  const { profile } = usePartnerAuth();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [jobs, setJobs] = useState<TaskAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (!profile?.id) {
      setJobs([]);
      setError('Your partner profile is not available.');
      setLoading(false);
      return;
    }
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setJobs(await earningsService.getTaskHistory(profile.id, filter));
    } catch {
      setError('Unable to load jobs. Check your connection and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, profile]);

  useEffect(() => {
    const initialLoad = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(initialLoad);
  }, [load]);

  const renderItem = useCallback(({ item }: { item: TaskAssignmentItem }) => <JobRow item={item} />, []);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>My Jobs</Text>
        <Text style={styles.subtitle}>Your completed and cancelled work</Text>
      </View>
      <View style={styles.filters} accessibilityRole="tablist">
        {filters.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === item.key }}
            onPress={() => setFilter(item.key)}
            style={[styles.filter, filter === item.key && styles.filterActive]}
          >
            <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator size="large" color={ServenticaTokens.colors.purplePrimary} />
          <Text style={styles.stateText}>Loading jobs…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <AlertCircle size={34} color={ServenticaTokens.colors.warningAmber} />
          <Text style={styles.stateTitle}>Unable to load jobs</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.retry}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={jobs}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, jobs.length === 0 && styles.emptyList]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
          ListEmptyComponent={
            <View style={styles.state}>
              <CalendarClock size={36} color={ServenticaTokens.colors.purplePrimary} />
              <Text style={styles.stateTitle}>No {filter === 'ALL' ? '' : filter.toLowerCase()} jobs</Text>
              <Text style={styles.stateText}>Jobs in this category will appear here.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ServenticaTokens.colors.background },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, backgroundColor: ServenticaTokens.colors.surface },
  title: { fontFamily: 'Lexend_800ExtraBold', fontSize: 26, color: ServenticaTokens.colors.textPrimary },
  subtitle: { marginTop: 3, fontFamily: 'Lexend_400Regular', fontSize: 13, color: ServenticaTokens.colors.textSecondary },
  filters: { padding: 12, flexDirection: 'row', gap: 8, backgroundColor: ServenticaTokens.colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ServenticaTokens.colors.borderSubtle },
  filter: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: ServenticaTokens.colors.surfaceMuted },
  filterActive: { backgroundColor: ServenticaTokens.colors.purplePrimary },
  filterText: { fontFamily: 'Lexend_600SemiBold', fontSize: 12, color: ServenticaTokens.colors.textSecondary },
  filterTextActive: { color: '#FFFFFF' },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  emptyList: { flexGrow: 1 },
  card: { borderRadius: 17, padding: 16, gap: 10, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  orderNumber: { flex: 1, fontFamily: 'Lexend_600SemiBold', fontSize: 12, color: ServenticaTokens.colors.textSecondary },
  service: { fontFamily: 'Lexend_700Bold', fontSize: 17, lineHeight: 23, color: ServenticaTokens.colors.textPrimary },
  statusBadge: { minHeight: 30, paddingHorizontal: 9, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 5 },
  completedBadge: { backgroundColor: ServenticaTokens.colors.serviceGreenSubtle },
  cancelledBadge: { backgroundColor: ServenticaTokens.colors.offlineRedSubtle },
  statusText: { fontFamily: 'Lexend_700Bold', fontSize: 10 },
  completedText: { color: '#166534' },
  cancelledText: { color: '#991B1B' },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  detail: { flex: 1, fontFamily: 'Lexend_400Regular', fontSize: 13, lineHeight: 19, color: ServenticaTokens.colors.textSecondary },
  reason: { padding: 10, borderRadius: 10, backgroundColor: ServenticaTokens.colors.warningSubtle, fontFamily: 'Lexend_500Medium', fontSize: 12, color: '#92400E' },
  footer: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ServenticaTokens.colors.borderSubtle, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  footerLabel: { flex: 1, fontFamily: 'Lexend_500Medium', fontSize: 12, color: ServenticaTokens.colors.textSecondary },
  amount: { fontFamily: 'Lexend_800ExtraBold', fontSize: 18, color: ServenticaTokens.colors.serviceGreen, fontVariant: ['tabular-nums'] },
  state: { flex: 1, minHeight: 260, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  stateTitle: { fontFamily: 'Lexend_700Bold', fontSize: 18, color: ServenticaTokens.colors.textPrimary, textAlign: 'center' },
  stateText: { fontFamily: 'Lexend_400Regular', fontSize: 13, lineHeight: 19, color: ServenticaTokens.colors.textSecondary, textAlign: 'center' },
  retry: { minHeight: 48, minWidth: 132, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purplePrimary },
  retryText: { fontFamily: 'Lexend_700Bold', fontSize: 14, color: '#FFFFFF' },
});
