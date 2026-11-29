import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  Clock,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  LogOut,
  ArrowRight,
  FileEdit,
  GraduationCap,
  Sparkles,
  Phone,
  Briefcase,
  MapPin,
  Car,
  Zap,
} from 'lucide-react-native';
import { PartnerColors, ServenticaTokens } from '../theme/colors';
import { usePartnerAuth } from '../context/AuthContext';
import { PartnerOnboardingStatus } from '../types/partner.types';

interface PartnerApplicationStatusScreenProps {
  statusOverride?: PartnerOnboardingStatus;
  onEditApplication?: () => void;
  onProceedToHome?: () => void;
}

export const PartnerApplicationStatusScreen: React.FC<PartnerApplicationStatusScreenProps> = ({
  statusOverride,
  onEditApplication,
  onProceedToHome,
}) => {
  const { profile, user, refreshProfile, logout } = usePartnerAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [devStatusOverride, setDevStatusOverride] = useState<PartnerOnboardingStatus | null>(null);
  const [devTaps, setDevTaps] = useState(0);

  // Derive active status: priority is devStatusOverride, statusOverride, profile?.onboarding_status, metadata, or is_verified
  const rawStatus =
    devStatusOverride ||
    statusOverride ||
    profile?.onboarding_status ||
    (profile?.metadata as any)?.onboarding_status ||
    (profile?.is_verified ? 'APPROVED' : 'UNDER_REVIEW');

  const status: PartnerOnboardingStatus = rawStatus as PartnerOnboardingStatus;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleContactSupport = () => {
    void Linking.openURL('tel:+918000000000').catch(() => {
      // Graceful fallback
    });
  };

  const partnerName = profile?.full_name || user?.user_metadata?.full_name || 'Partner';
  const partnerPhone = profile?.phone || user?.phone || 'Verified Phone';
  const skillsCount = profile?.metadata?.skills?.length || 0;
  const operatingCity = profile?.metadata?.city || 'Bengaluru';
  const vehicle = profile?.metadata?.vehicle?.type || 'Standard';

  // 1. Render Status-specific Hero Card
  const renderStatusHeader = () => {
    switch (status) {
      case 'APPROVED':
        return (
          <View style={[styles.statusHeroCard, styles.heroApproved]}>
            <View style={[styles.heroIconCircle, { backgroundColor: '#DCFCE7' }]}>
              <Sparkles size={32} color="#16A34A" />
            </View>
            <View style={styles.statusPillApproved}>
              <Text style={styles.statusPillTextApproved}>OFFICIALLY APPROVED</Text>
            </View>
            <Text style={styles.heroTitle}>Welcome to Serventica!</Text>
            <Text style={styles.heroSubtitle}>
              Congratulations, {partnerName}! Your profile and documents have been verified. You are now authorized to accept instant dispatch orders.
            </Text>
            <TouchableOpacity
              style={styles.primaryActionButton}
              onPress={onProceedToHome}
              activeOpacity={0.88}
            >
              <Text style={styles.primaryActionText}>ENTER PARTNER WORKSPACE</Text>
              <ArrowRight size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        );

      case 'ACTION_REQUIRED':
        return (
          <View style={[styles.statusHeroCard, styles.heroActionRequired]}>
            <View style={[styles.heroIconCircle, { backgroundColor: '#FEF3C7' }]}>
              <ShieldAlert size={32} color="#D97706" />
            </View>
            <View style={styles.statusPillAction}>
              <Text style={styles.statusPillTextAction}>ACTION REQUIRED</Text>
            </View>
            <Text style={styles.heroTitle}>Information Needs Update</Text>
            <Text style={styles.heroSubtitle}>
              Our verification team reviewed your application. Please update your details or re-upload your document to complete approval.
            </Text>
            {profile?.rejection_reason || profile?.action_required_notes ? (
              <View style={styles.feedbackBox}>
                <AlertCircle size={16} color="#B45309" />
                <Text style={styles.feedbackText}>
                  {profile.action_required_notes || profile.rejection_reason}
                </Text>
              </View>
            ) : null}
            <TouchableOpacity
              style={styles.primaryActionButton}
              onPress={onEditApplication}
              activeOpacity={0.88}
            >
              <FileEdit size={18} color="#FFFFFF" />
              <Text style={styles.primaryActionText}>UPDATE APPLICATION</Text>
            </TouchableOpacity>
          </View>
        );

      case 'TRAINING_REQUIRED':
        return (
          <View style={[styles.statusHeroCard, styles.heroTraining]}>
            <View style={[styles.heroIconCircle, { backgroundColor: '#E0E7FF' }]}>
              <GraduationCap size={32} color="#4F46E5" />
            </View>
            <View style={styles.statusPillTraining}>
              <Text style={styles.statusPillTextTraining}>TRAINING & ORIENTATION</Text>
            </View>
            <Text style={styles.heroTitle}>Partner Orientation</Text>
            <Text style={styles.heroSubtitle}>
              Your documents are verified! Complete the brief 10-minute online orientation on service safety and etiquette to unlock dispatch access.
            </Text>
          </View>
        );

      case 'REJECTED':
        return (
          <View style={[styles.statusHeroCard, styles.heroRejected]}>
            <View style={[styles.heroIconCircle, { backgroundColor: '#FEE2E2' }]}>
              <AlertCircle size={32} color="#DC2626" />
            </View>
            <View style={styles.statusPillRejected}>
              <Text style={styles.statusPillTextRejected}>NOT APPROVED</Text>
            </View>
            <Text style={styles.heroTitle}>Application Not Approved</Text>
            <Text style={styles.heroSubtitle}>
              Thank you for applying. Unfortunately, your application could not be approved at this time based on our platform eligibility criteria.
            </Text>
            {profile?.rejection_reason ? (
              <View style={[styles.feedbackBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                <Text style={[styles.feedbackText, { color: '#B91C1C' }]}>
                  Reason: {profile.rejection_reason}
                </Text>
              </View>
            ) : null}
            <TouchableOpacity
              style={[styles.primaryActionButton, { backgroundColor: '#64748B' }]}
              onPress={handleContactSupport}
              activeOpacity={0.88}
            >
              <Phone size={18} color="#FFFFFF" />
              <Text style={styles.primaryActionText}>CONTACT SUPPORT</Text>
            </TouchableOpacity>
          </View>
        );

      case 'SUSPENDED':
        return (
          <View style={[styles.statusHeroCard, styles.heroRejected]}>
            <View style={[styles.heroIconCircle, { backgroundColor: '#FEE2E2' }]}>
              <ShieldAlert size={32} color="#DC2626" />
            </View>
            <View style={styles.statusPillRejected}>
              <Text style={styles.statusPillTextRejected}>ACCOUNT RESTRICTED</Text>
            </View>
            <Text style={styles.heroTitle}>Account Under Review</Text>
            <Text style={styles.heroSubtitle}>
              Your partner account is temporarily restricted due to policy or verification requirements. Please contact partner support to resolve.
            </Text>
          </View>
        );

      case 'UNDER_REVIEW':
      case 'SUBMITTED':
      default:
        return (
          <View style={styles.statusHeroCard}>
            <View style={styles.heroIconCircle}>
              <Clock size={32} color="#7C3AED" />
            </View>
            <View style={styles.statusPillReview}>
              <Text style={styles.statusPillTextReview}>APPLICATION UNDER REVIEW</Text>
            </View>
            <Text style={styles.heroTitle}>Application Submitted</Text>
            <Text style={styles.heroSubtitle}>
              Welcome, {partnerName}! Your application and documents are being verified by our operations team. You will be notified once activated.
            </Text>
            <View style={styles.slaBanner}>
              <Clock size={16} color="#7C3AED" />
              <Text style={styles.slaText}>
                Typical review turnaround: <Text style={styles.slaBold}>2–4 business hours</Text>
              </Text>
            </View>

            {__DEV__ && (
              <TouchableOpacity
                style={styles.devSimulateButton}
                onPress={() => setDevStatusOverride('APPROVED')}
                activeOpacity={0.8}
              >
                <Zap size={15} color="#7C3AED" />
                <Text style={styles.devSimulateText}>SIMULATE ADMIN APPROVAL (DEV)</Text>
              </TouchableOpacity>
            )}
          </View>
        );
    }
  };

  // 2. Render Verification Lifecycle Tracker
  const renderVerificationTimeline = () => {
    const isStep1Done = true;
    const isStep2Done = status === 'APPROVED' || status === 'TRAINING_REQUIRED';
    const isStep2Active = status === 'UNDER_REVIEW' || status === 'SUBMITTED' || status === 'ACTION_REQUIRED';
    const isStep3Done = status === 'APPROVED';
    const isStep3Active = status === 'TRAINING_REQUIRED';
    const isStep4Done = status === 'APPROVED';

    return (
      <View style={styles.timelineCard}>
        <Text style={styles.cardHeaderTitle}>Verification Progress</Text>

        {/* Step 1: Submission */}
        <View style={styles.timelineRow}>
          <View style={styles.timelineIndicatorColumn}>
            <View style={[styles.circleDot, styles.circleDotComplete]}>
              <CheckCircle2 size={16} color="#FFFFFF" />
            </View>
            <View style={[styles.verticalLine, isStep2Done || isStep2Active ? styles.lineComplete : null]} />
          </View>
          <View style={styles.timelineContent}>
            <Text style={styles.timelineTitle}>Application Received</Text>
            <Text style={styles.timelineDesc}>Personal profile, services, and payout details recorded.</Text>
          </View>
        </View>

        {/* Step 2: Operational Review */}
        <View style={styles.timelineRow}>
          <View style={styles.timelineIndicatorColumn}>
            <View
              style={[
                styles.circleDot,
                isStep2Done ? styles.circleDotComplete : isStep2Active ? styles.circleDotActive : styles.circleDotPending,
              ]}
            >
              {isStep2Done ? (
                <CheckCircle2 size={16} color="#FFFFFF" />
              ) : isStep2Active ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View style={styles.pendingDotInner} />
              )}
            </View>
            <View style={[styles.verticalLine, isStep3Done || isStep3Active ? styles.lineComplete : null]} />
          </View>
          <View style={styles.timelineContent}>
            <Text style={styles.timelineTitle}>
              {status === 'ACTION_REQUIRED' ? 'Document Action Needed' : 'Document & Background Verification'}
            </Text>
            <Text style={styles.timelineDesc}>
              {status === 'ACTION_REQUIRED'
                ? 'Review team requested an update on your submitted documents.'
                : 'Govt. identity check, police verification screening, and service skill audit.'}
            </Text>
          </View>
        </View>

        {/* Step 3: Orientation */}
        <View style={styles.timelineRow}>
          <View style={styles.timelineIndicatorColumn}>
            <View
              style={[
                styles.circleDot,
                isStep3Done ? styles.circleDotComplete : isStep3Active ? styles.circleDotActive : styles.circleDotPending,
              ]}
            >
              {isStep3Done ? (
                <CheckCircle2 size={16} color="#FFFFFF" />
              ) : (
                <View style={styles.pendingDotInner} />
              )}
            </View>
            <View style={[styles.verticalLine, isStep4Done ? styles.lineComplete : null]} />
          </View>
          <View style={styles.timelineContent}>
            <Text style={styles.timelineTitle}>Partner Welcome & Orientation</Text>
            <Text style={styles.timelineDesc}>Short safety standards briefing and partner app dispatch tutorial.</Text>
          </View>
        </View>

        {/* Step 4: Dispatch Eligibility */}
        <View style={styles.timelineRow}>
          <View style={styles.timelineIndicatorColumn}>
            <View
              style={[
                styles.circleDot,
                isStep4Done ? styles.circleDotComplete : styles.circleDotPending,
              ]}
            >
              {isStep4Done ? (
                <CheckCircle2 size={16} color="#FFFFFF" />
              ) : (
                <View style={styles.pendingDotInner} />
              )}
            </View>
          </View>
          <View style={styles.timelineContent}>
            <Text style={styles.timelineTitle}>Home & Dispatch Eligibility</Text>
            <Text style={styles.timelineDesc}>Immediate live radar activation and customer wave dispatch access.</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Top Hero Ambient Glow */}
      <View style={styles.topBanner}>
        <View style={styles.ambientGlow} />
        <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              if (!__DEV__) return;
              const nextTaps = devTaps + 1;
              setDevTaps(nextTaps);
              if (nextTaps >= 3) {
                setDevTaps(0);
                const cycle: PartnerOnboardingStatus[] = [
                  'UNDER_REVIEW',
                  'TRAINING_REQUIRED',
                  'APPROVED',
                  'ACTION_REQUIRED',
                ];
                const currentIdx = cycle.indexOf(status);
                const nextStatus = cycle[(currentIdx + 1) % cycle.length];
                setDevStatusOverride(nextStatus);
              }
            }}
            style={styles.brandRow}
          >
            <Text style={styles.brandTitle}>Serventica<Text style={styles.brandDot}>.</Text></Text>
            <View style={styles.partnerBadge}>
              <Text style={styles.partnerBadgeText}>
                {devStatusOverride ? `DEV: ${devStatusOverride}` : 'PARTNER ONBOARDING'}
              </Text>
            </View>
          </TouchableOpacity>
        </SafeAreaView>
      </View>

      {/* Main Body */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Hero Card */}
        {renderStatusHeader()}

        {/* Progress Tracker */}
        {renderVerificationTimeline()}

        {/* Application Details Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.cardHeaderTitle}>Submitted Profile Summary</Text>

          <View style={styles.summaryRow}>
            <View style={styles.summaryLabelRow}>
              <Briefcase size={16} color="#64748B" />
              <Text style={styles.summaryLabel}>Services Configured</Text>
            </View>
            <Text style={styles.summaryValue}>{skillsCount > 0 ? `${skillsCount} Categories` : 'Standard'}</Text>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryLabelRow}>
              <MapPin size={16} color="#64748B" />
              <Text style={styles.summaryLabel}>Work Location</Text>
            </View>
            <Text style={styles.summaryValue}>{operatingCity}</Text>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryLabelRow}>
              <Car size={16} color="#64748B" />
              <Text style={styles.summaryLabel}>Transport</Text>
            </View>
            <Text style={styles.summaryValue}>{vehicle.replace('_', ' ')}</Text>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryLabelRow}>
              <Phone size={16} color="#64748B" />
              <Text style={styles.summaryLabel}>Registered Phone</Text>
            </View>
            <Text style={styles.summaryValue}>+91 {partnerPhone.slice(-10)}</Text>
          </View>
        </View>

        {/* Check Status Button */}
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={isRefreshing}
          activeOpacity={0.88}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <View style={styles.refreshButtonContent}>
              <RefreshCw size={18} color="#FFFFFF" />
              <Text style={styles.refreshButtonText}>CHECK VERIFICATION STATUS</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Sign Out CTA */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={logout}
          activeOpacity={0.7}
        >
          <LogOut size={16} color="#64748B" />
          <Text style={styles.logoutText}>Sign Out of Partner Portal</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8FF',
  },
  topBanner: {
    height: 120,
    backgroundColor: '#2E1065',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  ambientGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#7C3AED',
    opacity: 0.35,
  },
  topSafeArea: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTitle: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  brandDot: {
    color: '#F59E0B',
  },
  partnerBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  partnerBadgeText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 10,
    color: '#F1F5F9',
    letterSpacing: 0.8,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  statusHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E9D5FF',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  heroApproved: {
    borderColor: '#BBF7D0',
    shadowColor: '#16A34A',
  },
  heroActionRequired: {
    borderColor: '#FDE68A',
    shadowColor: '#D97706',
  },
  heroTraining: {
    borderColor: '#C7D2FE',
    shadowColor: '#4F46E5',
  },
  heroRejected: {
    borderColor: '#FECACA',
    shadowColor: '#DC2626',
  },
  heroIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  statusPillReview: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  statusPillTextReview: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#6D28D9',
    letterSpacing: 0.6,
  },
  statusPillApproved: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  statusPillTextApproved: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#15803D',
    letterSpacing: 0.6,
  },
  statusPillAction: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  statusPillTextAction: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#B45309',
    letterSpacing: 0.6,
  },
  statusPillTraining: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  statusPillTextTraining: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#4338CA',
    letterSpacing: 0.6,
  },
  statusPillRejected: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 12,
  },
  statusPillTextRejected: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#B91C1C',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 20,
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  heroSubtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  slaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 4,
  },
  slaText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 12,
    color: '#475569',
  },
  slaBold: {
    fontFamily: 'Lexend_700Bold',
    color: '#6D28D9',
  },
  devSimulateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF5FF',
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 14,
  },
  devSimulateText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#7C3AED',
    letterSpacing: 0.6,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    width: '100%',
  },
  feedbackText: {
    flex: 1,
    fontFamily: 'Lexend_500Medium',
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
  },
  primaryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#7C3AED',
    height: 50,
    borderRadius: 14,
    width: '100%',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryActionText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardHeaderTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 16,
    color: '#0F172A',
    marginBottom: 18,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 14,
  },
  timelineIndicatorColumn: {
    alignItems: 'center',
    width: 24,
  },
  circleDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDotComplete: {
    backgroundColor: '#10B981',
  },
  circleDotActive: {
    backgroundColor: '#7C3AED',
  },
  circleDotPending: {
    backgroundColor: '#E2E8F0',
  },
  pendingDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#94A3B8',
  },
  verticalLine: {
    width: 2,
    height: 44,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  lineComplete: {
    backgroundColor: '#10B981',
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 22,
  },
  timelineTitle: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 4,
  },
  timelineDesc: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  summaryLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryLabel: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#64748B',
  },
  summaryValue: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  refreshButton: {
    backgroundColor: '#7C3AED',
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
    marginTop: 4,
  },
  refreshButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refreshButtonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  logoutText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#64748B',
  },
});
