import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image } from 'react-native';
import { Edit2, CheckSquare, Square, ShieldCheck, User } from 'lucide-react-native';
import { PartnerOnboardingDraft } from '../../../types/partner.types';
import { PlatformService } from '../../../services/onboarding.service';

interface Step9Props {
  draft: PartnerOnboardingDraft;
  allServices: PlatformService[];
  agreedToDeclaration: boolean;
  onToggleDeclaration: () => void;
  onJumpToStep: (stepNumber: number) => void;
}

export const Step9ReviewApplication: React.FC<Step9Props> = ({
  draft,
  allServices,
  agreedToDeclaration,
  onToggleDeclaration,
  onJumpToStep,
}) => {
  const selectedServiceNames = (draft.selectedServices || [])
    .map((id) => allServices.find((s) => s.id === id)?.name || id)
    .slice(0, 3);
  const remainingServicesCount = (draft.selectedServices?.length || 0) - selectedServiceNames.length;

  const maskNumber = (num?: string, visibleLastDigits = 4) => {
    if (!num) return 'Not provided';
    const clean = num.replace(/\D/g, '');
    if (clean.length <= visibleLastDigits) return clean;
    const masked = '•'.repeat(clean.length - visibleLastDigits);
    return `${masked} ${clean.slice(-visibleLastDigits)}`;
  };

  return (
    <View style={styles.container}>
      {/* 1. Personal & Contact */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          <TouchableOpacity onPress={() => onJumpToStep(1)} style={styles.editBtn}>
            <Edit2 size={14} color="#7C3AED" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.personalRow}>
          {draft.avatarUri ? (
            <Image source={{ uri: draft.avatarUri }} style={styles.avatarThumbnail} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <User size={20} color="#94A3B8" />
            </View>
          )}
          <View style={styles.personalTextGroup}>
            <Text style={styles.nameText}>
              {draft.firstName} {draft.lastName}
            </Text>
            <Text style={styles.metaText}>+91 {draft.phone || 'Phone verified'}</Text>
          </View>
        </View>
      </View>

      {/* 2. Services & Experience */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Services & Experience</Text>
          <TouchableOpacity onPress={() => onJumpToStep(3)} style={styles.editBtn}>
            <Edit2 size={14} color="#7C3AED" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.servicesPillsWrap}>
          {selectedServiceNames.map((name, i) => (
            <View key={i} style={styles.servicePill}>
              <Text style={styles.servicePillText}>{name}</Text>
            </View>
          ))}
          {remainingServicesCount > 0 ? (
            <View style={[styles.servicePill, styles.servicePillMore]}>
              <Text style={styles.servicePillMoreText}>+{remainingServicesCount} more</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Experience:</Text>
          <Text style={styles.detailValue}>{draft.experienceLevel || '1–2 years'}</Text>
        </View>
      </View>

      {/* 3. Transport Details */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Transport</Text>
          <TouchableOpacity onPress={() => onJumpToStep(5)} style={styles.editBtn}>
            <Edit2 size={14} color="#7C3AED" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Mode of Travel:</Text>
          <Text style={styles.detailValue}>{draft.vehicleType.replace('_', ' ')}</Text>
        </View>
        {draft.vehicleNumber ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Registration No:</Text>
            <Text style={styles.detailValue}>{draft.vehicleNumber}</Text>
          </View>
        ) : null}
      </View>

      {/* 4. Identity Documents */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Documents</Text>
          <TouchableOpacity onPress={() => onJumpToStep(6)} style={styles.editBtn}>
            <Edit2 size={14} color="#7C3AED" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Aadhaar:</Text>
          <Text style={styles.detailValue}>{maskNumber(draft.documents?.aadhaarNumber, 4)}</Text>
        </View>
        {draft.documents?.panNumber ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>PAN Card:</Text>
            <Text style={styles.detailValue}>{draft.documents.panNumber}</Text>
          </View>
        ) : null}
        {draft.documents?.drivingLicenseNumber ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Driving License:</Text>
            <Text style={styles.detailValue}>{draft.documents.drivingLicenseNumber}</Text>
          </View>
        ) : null}
      </View>

      {/* 5. Work Location */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Work Location</Text>
          <TouchableOpacity onPress={() => onJumpToStep(7)} style={styles.editBtn}>
            <Edit2 size={14} color="#7C3AED" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>City:</Text>
          <Text style={styles.detailValue}>{draft.workLocation.city}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Operating Zone:</Text>
          <Text style={styles.detailValue}>{draft.workLocation.operatingZone}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Max Radius:</Text>
          <Text style={styles.detailValue}>{draft.workLocation.serviceRadiusKm} km</Text>
        </View>
      </View>

      {/* 6. Bank Payout Details */}
      <View style={styles.reviewCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Bank Details</Text>
          <TouchableOpacity onPress={() => onJumpToStep(8)} style={styles.editBtn}>
            <Edit2 size={14} color="#7C3AED" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Account Holder:</Text>
          <Text style={styles.detailValue}>{draft.payoutDetails.accountHolderName || 'Not entered'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Account Number:</Text>
          <Text style={styles.detailValue}>{maskNumber(draft.payoutDetails.accountNumber, 4)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>IFSC Code:</Text>
          <Text style={styles.detailValue}>{draft.payoutDetails.ifscCode || 'Not entered'}</Text>
        </View>
      </View>

      {/* Mandatory Partner Declaration */}
      <TouchableOpacity
        style={styles.declarationRow}
        onPress={onToggleDeclaration}
        activeOpacity={0.8}
      >
        {agreedToDeclaration ? (
          <CheckSquare size={20} color="#7C3AED" style={{ marginTop: 2 }} />
        ) : (
          <Square size={20} color="#94A3B8" style={{ marginTop: 2 }} />
        )}
        <Text style={styles.declarationText}>
          I confirm that all details provided are true and accurate. I agree to the{' '}
          <Text style={styles.declarationLink}>Partner Code of Conduct</Text> and{' '}
          <Text style={styles.declarationLink}>Terms of Service</Text>.
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  sectionTitle: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#0F172A',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#F5F3FF',
  },
  editText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 12,
    color: '#7C3AED',
  },
  personalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarThumbnail: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E2E8F0',
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  personalTextGroup: {
    gap: 2,
  },
  nameText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 16,
    color: '#0F172A',
  },
  metaText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#64748B',
  },
  servicesPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  servicePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  servicePillText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 12,
    color: '#334155',
  },
  servicePillMore: {
    backgroundColor: '#F5F3FF',
  },
  servicePillMoreText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 12,
    color: '#7C3AED',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#64748B',
  },
  detailValue: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  declarationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FAF8FF',
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
  },
  declarationText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#334155',
    flex: 1,
    lineHeight: 19,
  },
  declarationLink: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#7C3AED',
  },
});
