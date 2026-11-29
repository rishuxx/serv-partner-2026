import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput, Image, Alert } from 'react-native';
import { ShieldCheck, FileText, CheckCircle2, Upload, AlertCircle, RefreshCw } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';

interface Step6Props {
  vehicleType: string;
  aadhaarNumber?: string;
  aadhaarUri?: string;
  panNumber?: string;
  panUri?: string;
  drivingLicenseNumber?: string;
  drivingLicenseUri?: string;
  onChangeAadhaarNumber: (val: string) => void;
  onAadhaarUploaded: (uri: string) => void;
  onChangePanNumber: (val: string) => void;
  onPanUploaded: (uri: string) => void;
  onChangeDrivingLicenseNumber: (val: string) => void;
  onDrivingLicenseUploaded: (uri: string) => void;
}

export const Step6IdentityDocs: React.FC<Step6Props> = ({
  vehicleType,
  aadhaarNumber = '',
  aadhaarUri,
  panNumber = '',
  panUri,
  drivingLicenseNumber = '',
  drivingLicenseUri,
  onChangeAadhaarNumber,
  onAadhaarUploaded,
  onChangePanNumber,
  onPanUploaded,
  onChangeDrivingLicenseNumber,
  onDrivingLicenseUploaded,
}) => {
  const requiresDrivingLicense = vehicleType === 'TWO_WHEELER' || vehicleType === 'CAR';

  const pickDocumentImage = async (onSuccess: (uri: string) => void) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Media library access is required to upload document images.');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!res.canceled && res.assets && res.assets.length > 0) {
        onSuccess(res.assets[0].uri);
      }
    } catch (err: any) {
      Alert.alert('Upload Error', err.message || 'Failed to select document');
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Aadhaar Verification Card */}
      <View style={styles.docCard}>
        <View style={styles.docHeader}>
          <View style={styles.iconCircle}>
            <FileText size={20} color="#7C3AED" />
          </View>
          <View style={styles.headerTextGroup}>
            <Text style={styles.docTitle}>Aadhaar Card</Text>
            <Text style={styles.docSubtitle}>Primary National Identity Document</Text>
          </View>
          {aadhaarUri ? (
            <View style={styles.verifiedBadge}>
              <CheckCircle2 size={16} color="#10B981" />
              <Text style={styles.verifiedText}>Uploaded</Text>
            </View>
          ) : null}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Enter 12-digit Aadhaar number"
          placeholderTextColor="#94A3B8"
          keyboardType="number-pad"
          maxLength={14}
          value={aadhaarNumber}
          onChangeText={(val) => {
            const clean = val.replace(/\D/g, '').slice(0, 12);
            onChangeAadhaarNumber(clean);
          }}
        />

        <TouchableOpacity
          style={[styles.uploadButton, aadhaarUri ? styles.uploadButtonActive : null]}
          onPress={() => pickDocumentImage(onAadhaarUploaded)}
          activeOpacity={0.8}
        >
          {aadhaarUri ? (
            <View style={styles.uploadedRow}>
              <Image source={{ uri: aadhaarUri }} style={styles.thumbnail} />
              <Text style={styles.uploadedLabel}>Aadhaar Front Uploaded</Text>
              <RefreshCw size={14} color="#7C3AED" style={{ marginLeft: 'auto' }} />
            </View>
          ) : (
            <View style={styles.uploadRow}>
              <Upload size={16} color="#7C3AED" />
              <Text style={styles.uploadText}>Upload Aadhaar Photo</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* 2. PAN Card (Optional for threshold earnings) */}
      <View style={styles.docCard}>
        <View style={styles.docHeader}>
          <View style={styles.iconCircle}>
            <ShieldCheck size={20} color="#059669" />
          </View>
          <View style={styles.headerTextGroup}>
            <Text style={styles.docTitle}>PAN Card (Optional)</Text>
            <Text style={styles.docSubtitle}>Required for tax deductions & payouts above ₹10,000</Text>
          </View>
          {panUri ? (
            <View style={styles.verifiedBadge}>
              <CheckCircle2 size={16} color="#10B981" />
              <Text style={styles.verifiedText}>Uploaded</Text>
            </View>
          ) : null}
        </View>

        <TextInput
          style={styles.input}
          placeholder="e.g. ABCDE1234F"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
          maxLength={10}
          value={panNumber}
          onChangeText={(val) => onChangePanNumber(val.toUpperCase())}
        />

        <TouchableOpacity
          style={[styles.uploadButton, panUri ? styles.uploadButtonActive : null]}
          onPress={() => pickDocumentImage(onPanUploaded)}
          activeOpacity={0.8}
        >
          {panUri ? (
            <View style={styles.uploadedRow}>
              <Image source={{ uri: panUri }} style={styles.thumbnail} />
              <Text style={styles.uploadedLabel}>PAN Card Uploaded</Text>
              <RefreshCw size={14} color="#7C3AED" style={{ marginLeft: 'auto' }} />
            </View>
          ) : (
            <View style={styles.uploadRow}>
              <Upload size={16} color="#059669" />
              <Text style={[styles.uploadText, { color: '#059669' }]}>Upload PAN Photo</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* 3. Driving License — STRICTLY CONDITIONAL based on vehicle type */}
      {requiresDrivingLicense ? (
        <View style={[styles.docCard, styles.dlCard]}>
          <View style={styles.docHeader}>
            <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
              <FileText size={20} color="#D97706" />
            </View>
            <View style={styles.headerTextGroup}>
              <Text style={styles.docTitle}>Driving License (Mandatory)</Text>
              <Text style={styles.docSubtitle}>Required because you selected {vehicleType.replace('_', ' ')}</Text>
            </View>
            {drivingLicenseUri ? (
              <View style={styles.verifiedBadge}>
                <CheckCircle2 size={16} color="#10B981" />
                <Text style={styles.verifiedText}>Uploaded</Text>
              </View>
            ) : null}
          </View>

          <TextInput
            style={styles.input}
            placeholder="e.g. KA-01-2022-1234567"
            placeholderTextColor="#94A3B8"
            autoCapitalize="characters"
            value={drivingLicenseNumber}
            onChangeText={(val) => onChangeDrivingLicenseNumber(val.toUpperCase())}
          />

          <TouchableOpacity
            style={[styles.uploadButton, drivingLicenseUri ? styles.uploadButtonActive : null]}
            onPress={() => pickDocumentImage(onDrivingLicenseUploaded)}
            activeOpacity={0.8}
          >
            {drivingLicenseUri ? (
              <View style={styles.uploadedRow}>
                <Image source={{ uri: drivingLicenseUri }} style={styles.thumbnail} />
                <Text style={styles.uploadedLabel}>Driving License Uploaded</Text>
                <RefreshCw size={14} color="#7C3AED" style={{ marginLeft: 'auto' }} />
              </View>
            ) : (
              <View style={styles.uploadRow}>
                <Upload size={16} color="#D97706" />
                <Text style={[styles.uploadText, { color: '#D97706' }]}>Upload Driving License</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.dlExemptBox}>
          <Text style={styles.dlExemptText}>
            ✓ No Driving License required for non-motorized transport ({vehicleType}).
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  docCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  dlCard: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFDF5',
  },
  docHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextGroup: {
    flex: 1,
    gap: 2,
  },
  docTitle: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#0F172A',
  },
  docSubtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  verifiedText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: '#166534',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 14,
    fontFamily: 'Lexend_500Medium',
    fontSize: 15,
    color: '#0F172A',
  },
  uploadButton: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadButtonActive: {
    borderStyle: 'solid',
    borderColor: '#7C3AED',
    backgroundColor: '#FAF8FF',
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#7C3AED',
  },
  uploadedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  thumbnail: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  uploadedLabel: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  dlExemptBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 14,
  },
  dlExemptText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#166534',
  },
});
