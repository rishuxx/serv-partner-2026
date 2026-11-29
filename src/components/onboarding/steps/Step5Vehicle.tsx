import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, TextInput } from 'react-native';
import { Check } from 'lucide-react-native';

export const VEHICLE_OPTIONS = [
  { id: 'NONE', label: 'No Vehicle', subtext: 'Walking / Public Transport', icon: '🚶', isMotorVehicle: false },
  { id: 'BICYCLE', label: 'Bicycle', subtext: 'Pedal Cycle', icon: '🚲', isMotorVehicle: false },
  { id: 'TWO_WHEELER', label: 'Two-Wheeler', subtext: 'Motorcycle / Scooter', icon: '🛵', isMotorVehicle: true },
  { id: 'CAR', label: 'Car', subtext: 'Personal Car / Van', icon: '🚗', isMotorVehicle: true },
  { id: 'OTHER', label: 'Other Supported Transport', subtext: 'Shared or commercial', icon: '🚌', isMotorVehicle: false },
];

interface Step5Props {
  selectedVehicleType: string;
  vehicleNumber: string;
  onSelectVehicleType: (type: string) => void;
  onChangeVehicleNumber: (val: string) => void;
}

export const Step5Vehicle: React.FC<Step5Props> = ({
  selectedVehicleType,
  vehicleNumber,
  onSelectVehicleType,
  onChangeVehicleNumber,
}) => {
  const selectedConfig = VEHICLE_OPTIONS.find((v) => v.id === selectedVehicleType);
  const isMotorVehicle = selectedConfig?.isMotorVehicle || false;

  return (
    <View style={styles.container}>
      {/* Vehicle Options List */}
      <View style={styles.optionsList}>
        {VEHICLE_OPTIONS.map((item) => {
          const isSelected = selectedVehicleType === item.id;

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.card, isSelected ? styles.cardSelected : null]}
              onPress={() => onSelectVehicleType(item.id)}
              activeOpacity={0.8}
            >
              <View style={styles.cardContent}>
                <Text style={styles.emojiIcon}>{item.icon}</Text>
                <View style={styles.textGroup}>
                  <Text style={[styles.label, isSelected ? styles.labelSelected : null]}>
                    {item.label}
                  </Text>
                  <Text style={styles.subtext}>{item.subtext}</Text>
                </View>
              </View>

              <View style={[styles.radio, isSelected ? styles.radioSelected : null]}>
                {isSelected ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Conditional Vehicle Registration Number Field */}
      {isMotorVehicle ? (
        <View style={styles.conditionalField}>
          <Text style={styles.inputLabel}>Vehicle Registration Number (Optional)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. KA-01-AB-1234"
            placeholderTextColor="#94A3B8"
            value={vehicleNumber}
            onChangeText={onChangeVehicleNumber}
            autoCapitalize="characters"
          />
          <Text style={styles.helperNotice}>
            ℹ️ Since you travel using a motor vehicle, a Driving License will be requested in the document verification step.
          </Text>
        </View>
      ) : (
        <View style={styles.exemptNotice}>
          <Text style={styles.exemptText}>
            ✓ Partners traveling on foot or bicycle are exempt from providing a driving license.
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
  optionsList: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF8FF',
    borderWidth: 2,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emojiIcon: {
    fontSize: 24,
  },
  textGroup: {
    gap: 2,
  },
  label: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#0F172A',
  },
  labelSelected: {
    color: '#6D28D9',
  },
  subtext: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#7C3AED',
  },
  conditionalField: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
    marginTop: 6,
  },
  inputLabel: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#334155',
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 14,
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#0F172A',
  },
  helperNotice: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#6D28D9',
    lineHeight: 18,
    marginTop: 4,
  },
  exemptNotice: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 14,
    marginTop: 6,
  },
  exemptText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#166534',
    lineHeight: 18,
  },
});
