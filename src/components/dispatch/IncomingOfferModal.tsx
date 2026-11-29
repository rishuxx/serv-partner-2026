import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import {
  Zap,
  MapPin,
  ShieldCheck,
  X,
  Navigation,
} from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';
import { dispatchService, LiveDispatchOffer } from '../../services/dispatch.service';
import { alertService } from '../../services/alert.service';

interface IncomingOfferModalProps {
  visible: boolean;
  offer: LiveDispatchOffer | null;
  onAccept: (dispatchRequestId: string) => Promise<void>;
  onReject: (dispatchRequestId: string) => Promise<void>;
  isAccepting: boolean;
}

export const IncomingOfferModal: React.FC<IncomingOfferModalProps> = ({
  visible,
  offer,
  onAccept,
  onReject,
  isAccepting,
}) => {
  const [now, setNow] = useState(Date.now);
  const [progressAnim] = useState(() => new Animated.Value(1));
  const expiresAt = Date.parse(offer?.expires_at ?? '');
  const secondsRemaining = Math.max(0, Math.ceil((expiresAt - now) / 1000));

  useEffect(() => {
    if (!visible || !offer?.id || !Number.isFinite(expiresAt)) return;
    const start = Date.now();
    progressAnim.setValue(1);
    const animation = Animated.timing(progressAnim, {
      toValue: 0,
      duration: Math.max(0, expiresAt - start),
      useNativeDriver: false,
    });
    animation.start();
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => {
      clearInterval(timer);
      animation.stop();
    };
  }, [visible, offer?.id, offer?.wave_number, expiresAt, progressAnim]);

  if (!visible || !offer || !(secondsRemaining > 0)) return null;

  const estimatedEarnings = offer.booking?.total_amount == null
    ? null
    : Math.round(Number(offer.booking.total_amount) * 0.85);
  const onShow = () => {
    alertService.playOfferChime();
    console.log('[Dispatch] Offer popup displayed', offer.id, offer.wave_number);
    void dispatchService.recordOfferDisplayed(offer.id, offer.wave_number);
  };

  return (
    <Modal key={offer.id} visible={visible} transparent animationType="slide" onShow={onShow}
      onRequestClose={() => { if (!isAccepting) void onReject(offer.dispatch_request_id); }}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          {/* TOP BAR / DISMISS BUTTON */}
          <View style={styles.headerRow}>
            <View style={styles.waveBadge}>
              <Zap size={14} color={ServenticaTokens.colors.brandNavy} />
              <Text style={styles.waveBadgeText}>DISPATCH WAVE {offer.wave_number || 1}</Text>
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => onReject(offer.dispatch_request_id)}
              disabled={isAccepting}
            >
              <X size={18} color={ServenticaTokens.colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* COUNTDOWN PROGRESS BAR */}
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.timerText}>
            Respond within {secondsRemaining}s before wave expires
          </Text>

          {/* PAYOUT HERO */}
          <View style={styles.payoutContainer}>
            <Text style={styles.payoutLabel}>ESTIMATED EARNINGS</Text>
            <Text style={styles.payoutAmount}>₹{estimatedEarnings}</Text>
            <View style={styles.guaranteePill}>
              <ShieldCheck size={13} color={ServenticaTokens.colors.serviceGreen} />
              <Text style={styles.guaranteeText}>Guaranteed Instant Payout</Text>
            </View>
          </View>

          {/* SERVICE DETAILS */}
          <View style={styles.serviceCard}>
            <Text style={styles.serviceName}>
              {offer.booking?.service_name || 'Instant Home Service'}
            </Text>
            {offer.booking?.booking_number && (
              <Text style={styles.bookingNumber}>Order #{offer.booking.booking_number}</Text>
            )}

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <MapPin size={18} color={ServenticaTokens.colors.serviceGreen} />
              <View style={styles.detailTextCol}>
                <Text style={styles.detailTitle}>Customer Location</Text>
                <Text style={styles.detailSubtitle} numberOfLines={2}>
                  {offer.booking?.address_snippet || 'Verified Area'}
                </Text>
              </View>
            </View>

            <View style={[styles.detailRow, { marginTop: 12 }]}>
              <Navigation size={18} color={ServenticaTokens.colors.brandGoldText} />
              <View style={styles.detailTextCol}>
                <Text style={styles.detailTitle}>Pickup Distance & ETA</Text>
                <Text style={styles.detailSubtitle}>
                  {offer.straight_line_distance_km} km away • approx. {offer.estimated_eta_minutes} mins travel
                </Text>
              </View>
            </View>
          </View>

          {/* ACTION BUTTONS */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.declineBtn}
              onPress={() => onReject(offer.dispatch_request_id)}
              disabled={isAccepting}
              activeOpacity={0.8}
            >
              <Text style={styles.declineBtnText}>PASS</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={() => onAccept(offer.dispatch_request_id)}
              disabled={isAccepting}
              activeOpacity={0.85}
            >
              {isAccepting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.acceptBtnText}>ACCEPT JOB NOW</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: ServenticaTokens.colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  waveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ServenticaTokens.colors.brandGoldSubtle,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: ServenticaTokens.radii.sm,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.borderGold,
  },
  waveBadgeText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: ServenticaTokens.colors.brandNavy,
    marginLeft: 5,
    letterSpacing: 0.6,
  },
  closeBtn: {
    padding: 6,
  },
  progressTrack: {
    height: 5,
    backgroundColor: ServenticaTokens.colors.surfaceBorder,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressBar: {
    height: '100%',
    backgroundColor: ServenticaTokens.colors.warningAmber,
  },
  timerText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 11,
    color: ServenticaTokens.colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  payoutContainer: {
    alignItems: 'center',
    backgroundColor: ServenticaTokens.colors.surface,
    paddingVertical: 18,
    borderRadius: ServenticaTokens.radii.lg,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    marginBottom: 16,
  },
  payoutLabel: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: ServenticaTokens.colors.textMuted,
    letterSpacing: 0.8,
  },
  payoutAmount: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 36,
    color: ServenticaTokens.colors.serviceGreen,
    marginVertical: 4,
  },
  guaranteePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ServenticaTokens.colors.serviceGreenSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: ServenticaTokens.radii.pill,
  },
  guaranteeText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: ServenticaTokens.colors.serviceGreen,
    marginLeft: 5,
  },
  serviceCard: {
    backgroundColor: ServenticaTokens.colors.surface,
    borderRadius: ServenticaTokens.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    marginBottom: 20,
  },
  serviceName: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 17,
    color: ServenticaTokens.colors.textPrimary,
  },
  bookingNumber: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: ServenticaTokens.colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: ServenticaTokens.colors.surfaceBorder,
    marginVertical: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailTextCol: {
    marginLeft: 10,
    flex: 1,
  },
  detailTitle: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 12,
    color: ServenticaTokens.colors.textPrimary,
  },
  detailSubtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: ServenticaTokens.colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: ServenticaTokens.radii.md,
    backgroundColor: ServenticaTokens.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
  },
  declineBtnText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 14,
    color: ServenticaTokens.colors.textSecondary,
    letterSpacing: 0.5,
  },
  acceptBtn: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: ServenticaTokens.radii.md,
    backgroundColor: ServenticaTokens.colors.serviceGreen,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ServenticaTokens.colors.serviceGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  acceptBtnText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
});
