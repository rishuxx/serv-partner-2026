import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Clock, ShieldCheck, LogOut, CheckCircle2, MapPin, Briefcase, RefreshCw } from 'lucide-react-native';
import { ServenticaTokens } from '../theme/colors';
import { usePartnerAuth } from '../context/AuthContext';

export const PartnerVerificationScreen: React.FC = () => {
  const { profile, refreshProfile, logout } = usePartnerAuth();
  const [refreshing, setRefreshing] = useState(false);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.iconCircle}>
          <Clock size={40} color={ServenticaTokens.colors.brandGold} />
        </View>

        <Text style={styles.title}>Application Under Review</Text>
        <Text style={styles.subtitle}>
          Welcome, {profile?.full_name || 'Partner'}! Your application has been submitted and is currently being reviewed by our operations team.
        </Text>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Partner ID</Text>
            <Text style={styles.infoValue}>
              {profile?.id ? profile.id.substring(0, 8).toUpperCase() + '...' : 'Pending'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Selected Services</Text>
            <Text style={styles.infoValue}>
              {profile?.metadata?.skills ? `${profile.metadata.skills.length} Selected` : 'Configured'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Operating Area</Text>
            <Text style={styles.infoValue}>
              {profile?.metadata?.city || 'Bengaluru'} ({profile?.metadata?.base_location?.serviceRadiusKm || 15} km)
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Compliance Status</Text>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>PENDING APPROVAL</Text>
            </View>
          </View>
        </View>

        <View style={styles.stepListCard}>
          <Text style={styles.stepListTitle}>What happens next?</Text>
          <View style={styles.stepItem}>
            <CheckCircle2 size={18} color={ServenticaTokens.colors.serviceGreen} style={styles.stepIcon} />
            <Text style={styles.stepText}>Application and identity verified by our operations team (within 2-4 hours).</Text>
          </View>
          <View style={styles.stepItem}>
            <CheckCircle2 size={18} color={ServenticaTokens.colors.serviceGreen} style={styles.stepIcon} />
            <Text style={styles.stepText}>Your account is activated for instant wave dispatch.</Text>
          </View>
          <View style={styles.stepItem}>
            <CheckCircle2 size={18} color={ServenticaTokens.colors.serviceGreen} style={styles.stepIcon} />
            <Text style={styles.stepText}>You toggle &quot;Online&quot; on your dashboard and begin receiving nearby orders.</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={async () => {
            setRefreshing(true);
            await refreshProfile();
            setRefreshing(false);
          }}
          disabled={refreshing}
          activeOpacity={0.85}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={ServenticaTokens.colors.textInverse} />
          ) : (
            <>
              <RefreshCw size={16} color={ServenticaTokens.colors.textInverse} style={{ marginRight: 8 }} />
              <Text style={styles.refreshButtonText}>Check Approval Status</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={logout} activeOpacity={0.8}>
          <LogOut size={16} color={ServenticaTokens.colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={styles.logoutText}>Sign Out of Partner Portal</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ServenticaTokens.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    paddingTop: 48,
    paddingBottom: 40,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: ServenticaTokens.colors.brandGoldSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(247, 202, 73, 0.4)',
  },
  title: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 22,
    color: ServenticaTokens.colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: ServenticaTokens.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 24,
    maxWidth: 300,
  },
  infoCard: {
    width: '100%',
    backgroundColor: ServenticaTokens.colors.surface,
    borderRadius: ServenticaTokens.radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: ServenticaTokens.colors.surfaceBorder,
  },
  infoLabel: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: ServenticaTokens.colors.textSecondary,
  },
  infoValue: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: ServenticaTokens.colors.textPrimary,
  },
  statusPill: {
    backgroundColor: ServenticaTokens.colors.brandGoldSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: ServenticaTokens.radii.sm,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.borderGold,
  },
  statusPillText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 10,
    color: ServenticaTokens.colors.brandGoldText,
    letterSpacing: 0.8,
  },
  stepListCard: {
    width: '100%',
    backgroundColor: ServenticaTokens.colors.surface,
    borderRadius: ServenticaTokens.radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    marginBottom: 24,
  },
  stepListTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: ServenticaTokens.colors.textPrimary,
    marginBottom: 12,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  stepIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  stepText: {
    flex: 1,
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: ServenticaTokens.colors.textSecondary,
    lineHeight: 17,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ServenticaTokens.colors.brandGold,
    borderRadius: ServenticaTokens.radii.md,
    paddingVertical: 14,
    paddingHorizontal: 20,
    width: '100%',
    marginBottom: 14,
    shadowColor: ServenticaTokens.colors.brandGold,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  refreshButtonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: ServenticaTokens.colors.textInverse,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  logoutText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: ServenticaTokens.colors.textSecondary,
  },
});
