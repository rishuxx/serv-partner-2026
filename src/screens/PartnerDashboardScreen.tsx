import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Bell, BriefcaseBusiness, CheckCircle2, ChevronRight, CircleDollarSign, Power, ShieldAlert, WifiOff } from 'lucide-react-native';
import { usePartnerAuth } from '../context/AuthContext';
import { dispatchService } from '../services/dispatch.service';
import { EarningsHubData, earningsService } from '../services/earnings.service';
import { presenceService, PresenceState } from '../services/presence.service';
import { ServenticaTokens } from '../theme/colors';
import { ActiveJobData, ActiveJobScreen } from './ActiveJobScreen';

interface Props { onNavigateTab?: (tab: 'RADAR' | 'TASKS' | 'EARNINGS' | 'ACCOUNT') => void }

const money = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function PartnerDashboardScreen({ onNavigateTab }: Props) {
  const { profile, dutyStatus, isDutyLoading, toggleDuty, refreshProfile } = usePartnerAuth();
  const [presence, setPresence] = useState<PresenceState>(presenceService.getState());
  const [activeJob, setActiveJob] = useState<ActiveJobData | null>(null);
  const [earnings, setEarnings] = useState<EarningsHubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [job, earningsData] = await Promise.all([
        dispatchService.getActiveAssignedJob(),
        profile?.id ? earningsService.getEarningsHub(profile.id) : Promise.resolve(null),
      ]);
      setActiveJob(job);
      setEarnings(earningsData);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    const unsubscribePresence = presenceService.subscribe(setPresence);
    const appState = AppState.addEventListener('change', (state) => { if (state === 'active') void load(); });
    const initialLoad = setTimeout(() => { void load(); }, 0);
    return () => { clearTimeout(initialLoad); unsubscribePresence(); appState.remove(); };
  }, [load]);

  if (activeJob) {
    return (
      <ActiveJobScreen
        job={activeJob}
        partnerId={profile?.id}
        partnerName={profile?.full_name ?? 'Serventica Partner'}
        onJobCompleted={async () => { await refreshProfile(); await load(); }}
        onRefresh={() => void load(true)}
      />
    );
  }

  const online = dutyStatus === 'AVAILABLE';
  const uncertain = online && !presence.lastHeartbeatSuccess;
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || 'Partner';

  const callSafety = () => Alert.alert('Emergency support', 'Call the Serventica safety team?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Call now', onPress: () => void Linking.openURL('tel:1800737836') },
  ]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>SERVENTICA PARTNER</Text>
          <Text accessibilityRole="header" style={styles.greeting}>Hello, {firstName}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Notifications" style={styles.iconButton}>
          <Bell size={22} color={ServenticaTokens.colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      >
        {uncertain ? (
          <View style={styles.warning}>
            <WifiOff size={20} color="#92400E" />
            <View style={styles.warningCopy}>
              <Text style={styles.warningTitle}>Connection not confirmed</Text>
              <Text style={styles.warningText}>We cannot confirm that you are receiving new requests. Pull down to refresh.</Text>
            </View>
          </View>
        ) : null}

        <View style={[styles.availability, online ? styles.onlineCard : styles.offlineCard]}>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, online ? styles.onlineDot : styles.offlineDot]} />
            <Text style={styles.eyebrow}>{online ? 'YOU ARE ONLINE' : 'YOU ARE OFFLINE'}</Text>
          </View>
          <Text style={styles.statusTitle}>{online ? 'Ready for new jobs' : 'New requests are paused'}</Text>
          <Text style={styles.statusDescription}>
            {online ? 'Keep this app available and your location enabled.' : 'Go online when you are ready to receive work.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: isDutyLoading, disabled: isDutyLoading }}
            disabled={isDutyLoading}
            onPress={() => void toggleDuty()}
            style={({ pressed }) => [styles.dutyButton, online ? styles.offlineButton : styles.onlineButton, pressed && styles.pressed]}
          >
            {isDutyLoading ? <ActivityIndicator color="#FFFFFF" /> : <Power size={21} color="#FFFFFF" />}
            <Text style={styles.dutyButtonText}>{isDutyLoading ? 'Updating…' : online ? 'Go Offline' : 'Go Online'}</Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Today</Text>
          <Pressable accessibilityRole="button" onPress={() => onNavigateTab?.('EARNINGS')} style={styles.textButton}>
            <Text style={styles.textButtonLabel}>View earnings</Text><ChevronRight size={17} color={ServenticaTokens.colors.purplePrimary} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingCard}><ActivityIndicator color={ServenticaTokens.colors.purplePrimary} /></View>
        ) : (
          <View style={styles.metrics}>
            <View style={styles.metricCard}>
              <CircleDollarSign size={23} color={ServenticaTokens.colors.serviceGreen} />
              <Text selectable style={styles.metricValue}>{earnings ? money(earnings.todayEarnings) : '₹0'}</Text>
              <Text style={styles.metricLabel}>Confirmed earnings</Text>
            </View>
            <View style={styles.metricCard}>
              <CheckCircle2 size={23} color={ServenticaTokens.colors.purplePrimary} />
              <Text selectable style={styles.metricValue}>{earnings ? earnings.totalCompleted : 0}</Text>
              <Text style={styles.metricLabel}>Completed jobs</Text>
            </View>
          </View>
        )}

        <Pressable accessibilityRole="button" onPress={() => onNavigateTab?.('TASKS')} style={styles.nextCard}>
          <View style={styles.nextIcon}><BriefcaseBusiness size={24} color={ServenticaTokens.colors.purplePrimary} /></View>
          <View style={styles.nextCopy}>
            <Text style={styles.nextTitle}>No active job</Text>
            <Text style={styles.nextText}>{online ? 'You will see the next request here.' : 'Go online to receive instant job requests.'}</Text>
          </View>
          <ChevronRight size={20} color={ServenticaTokens.colors.textMuted} />
        </Pressable>

        <Pressable accessibilityRole="button" onPress={callSafety} style={styles.safetyButton}>
          <ShieldAlert size={20} color="#B91C1C" />
          <Text style={styles.safetyText}>Safety & emergency support</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ServenticaTokens.colors.background },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: ServenticaTokens.colors.surface },
  brand: { fontFamily: 'Lexend_700Bold', fontSize: 10, letterSpacing: 1.2, color: ServenticaTokens.colors.purplePrimary },
  greeting: { marginTop: 3, fontFamily: 'Lexend_800ExtraBold', fontSize: 24, color: ServenticaTokens.colors.textPrimary },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: ServenticaTokens.colors.surfaceMuted },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  warning: { padding: 14, flexDirection: 'row', gap: 10, borderRadius: 14, backgroundColor: ServenticaTokens.colors.warningSubtle, borderWidth: 1, borderColor: '#FDE68A' },
  warningCopy: { flex: 1, gap: 2 }, warningTitle: { fontFamily: 'Lexend_700Bold', fontSize: 13, color: '#92400E' }, warningText: { fontFamily: 'Lexend_400Regular', fontSize: 12, lineHeight: 17, color: '#78350F' },
  availability: { padding: 20, borderRadius: 22, borderWidth: 1, gap: 8 },
  onlineCard: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }, offlineCard: { backgroundColor: ServenticaTokens.colors.surface, borderColor: ServenticaTokens.colors.borderSubtle },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, statusDot: { width: 10, height: 10, borderRadius: 5 }, onlineDot: { backgroundColor: ServenticaTokens.colors.serviceGreen }, offlineDot: { backgroundColor: ServenticaTokens.colors.textMuted },
  eyebrow: { fontFamily: 'Lexend_800ExtraBold', fontSize: 11, letterSpacing: 0.8, color: ServenticaTokens.colors.textSecondary },
  statusTitle: { fontFamily: 'Lexend_800ExtraBold', fontSize: 24, lineHeight: 30, color: ServenticaTokens.colors.textPrimary },
  statusDescription: { fontFamily: 'Lexend_400Regular', fontSize: 13, lineHeight: 19, color: ServenticaTokens.colors.textSecondary },
  dutyButton: { minHeight: 56, marginTop: 8, borderRadius: 16, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' }, onlineButton: { backgroundColor: ServenticaTokens.colors.purplePrimary }, offlineButton: { backgroundColor: ServenticaTokens.colors.textPrimary }, pressed: { opacity: 0.7 },
  dutyButtonText: { fontFamily: 'Lexend_700Bold', fontSize: 15, color: '#FFFFFF' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { fontFamily: 'Lexend_800ExtraBold', fontSize: 19, color: ServenticaTokens.colors.textPrimary },
  textButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 2 }, textButtonLabel: { fontFamily: 'Lexend_600SemiBold', fontSize: 12, color: ServenticaTokens.colors.purplePrimary },
  loadingCard: { minHeight: 110, alignItems: 'center', justifyContent: 'center' }, metrics: { flexDirection: 'row', gap: 12 }, metricCard: { flex: 1, minHeight: 124, padding: 16, gap: 6, borderRadius: 17, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  metricValue: { fontFamily: 'Lexend_800ExtraBold', fontSize: 21, color: ServenticaTokens.colors.textPrimary, fontVariant: ['tabular-nums'] }, metricLabel: { fontFamily: 'Lexend_500Medium', fontSize: 11, lineHeight: 16, color: ServenticaTokens.colors.textSecondary },
  nextCard: { minHeight: 96, padding: 16, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  nextIcon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purpleSubtle }, nextCopy: { flex: 1, gap: 3 }, nextTitle: { fontFamily: 'Lexend_700Bold', fontSize: 15, color: ServenticaTokens.colors.textPrimary }, nextText: { fontFamily: 'Lexend_400Regular', fontSize: 12, lineHeight: 17, color: ServenticaTokens.colors.textSecondary },
  safetyButton: { minHeight: 52, paddingHorizontal: 16, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: ServenticaTokens.colors.offlineRedSubtle }, safetyText: { fontFamily: 'Lexend_700Bold', fontSize: 13, color: '#B91C1C' },
});
