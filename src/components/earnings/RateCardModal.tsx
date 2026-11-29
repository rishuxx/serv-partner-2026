import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { X, Coins, ShieldCheck, Zap, CloudRain, Moon, Award } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';
import { earningsService } from '../../services/earnings.service';

interface RateCardModalProps {
  visible: boolean;
  onClose: () => void;
}

export const RateCardModal: React.FC<RateCardModalProps> = ({ visible, onClose }) => {
  const rateCard = earningsService.getRateCard();

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.iconCircle}>
                <Coins size={20} color="#F59E0B" />
              </View>
              <View>
                <Text style={styles.title}>Partner Rate Card</Text>
                <Text style={styles.subtitle}>Transparent earnings per trip & incentives</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Base Pay Tier Card */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>PER TRIP STRUCTURE</Text>

              <View style={styles.rateRow}>
                <View style={styles.rateLeft}>
                  <Text style={styles.rateTitle}>Base Fare (Pickup & First 1 km)</Text>
                  <Text style={styles.rateDesc}>Guaranteed for every accepted assignment</Text>
                </View>
                <Text style={styles.rateAmount}>₹{rateCard.basePay}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.rateRow}>
                <View style={styles.rateLeft}>
                  <Text style={styles.rateTitle}>Distance Rate (Post 1 km)</Text>
                  <Text style={styles.rateDesc}>Calculated using high-accuracy Mapbox routing</Text>
                </View>
                <Text style={styles.rateAmount}>₹{rateCard.perKmRate} / km</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.rateRow}>
                <View style={styles.rateLeft}>
                  <Text style={styles.rateTitle}>Doorstep Service Bonus</Text>
                  <Text style={styles.rateDesc}>Upon successful customer OTP verification</Text>
                </View>
                <Text style={styles.rateAmount}>+ ₹{rateCard.doorstepBonus}</Text>
              </View>
            </View>

            {/* Dynamic Surges Card */}
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>SURGES & SPECIAL BONUSES</Text>

              <View style={styles.rateRow}>
                <View style={styles.iconBadge}>
                  <CloudRain size={18} color="#0284C7" />
                </View>
                <View style={styles.rateLeft}>
                  <Text style={styles.rateTitle}>Rain Surge</Text>
                  <Text style={styles.rateDesc}>Auto-enabled during bad weather alerts</Text>
                </View>
                <Text style={[styles.rateAmount, { color: '#0284C7' }]}>+ ₹{rateCard.rainSurgeBonus}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.rateRow}>
                <View style={styles.iconBadge}>
                  <Moon size={18} color="#6366F1" />
                </View>
                <View style={styles.rateLeft}>
                  <Text style={styles.rateTitle}>Late Night Hours (11 PM - 6 AM)</Text>
                  <Text style={styles.rateDesc}>Multiplied on base + distance</Text>
                </View>
                <Text style={[styles.rateAmount, { color: '#6366F1' }]}>{rateCard.nightSurgeMultiplier}x</Text>
              </View>
            </View>

            {/* Weekly Target Incentives */}
            <View style={[styles.card, { borderColor: '#E0E7FF', backgroundColor: '#F8FAFC' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Award size={18} color="#4F46E5" style={{ marginRight: 8 }} />
                <Text style={[styles.sectionHeader, { color: '#4F46E5', marginBottom: 0 }]}>
                  WEEKLY TARGET INCENTIVE
                </Text>
              </View>
              <Text style={styles.incentiveDesc}>
                Complete {rateCard.weeklyTargetMilestone} orders within the Monday–Sunday cycle to earn an additional ₹{rateCard.milestoneBonusAmount} directly in Wednesday’s bank transfer!
              </Text>
            </View>

            {/* Guarantee Note */}
            <View style={styles.guaranteeRow}>
              <ShieldCheck size={16} color="#0D8320" style={{ marginRight: 6 }} />
              <Text style={styles.guaranteeText}>
                100% of customer tips are transferred directly without any platform commission.
              </Text>
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.gotItBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.gotItText}>Got It</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 18,
    color: '#0F172A',
  },
  subtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  body: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },
  sectionHeader: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    letterSpacing: 0.8,
    color: '#64748B',
    marginBottom: 12,
  },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rateLeft: {
    flex: 1,
  },
  rateTitle: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#1E293B',
  },
  rateDesc: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  rateAmount: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 16,
    color: '#0D8320',
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  incentiveDesc: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  guaranteeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  guaranteeText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#0D8320',
    flex: 1,
  },
  gotItBtn: {
    backgroundColor: ServenticaTokens.colors.brandNavy,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  gotItText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },
});
