import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';

const EXPERIENCE_OPTIONS = [
  { id: 'NO_EXP', label: 'No experience' },
  { id: 'LESS_THAN_1', label: 'Less than 1 year' },
  { id: '1_TO_2', label: '1–2 years' },
  { id: '3_TO_5', label: '3–5 years' },
  { id: 'MORE_THAN_5', label: 'More than 5 years' },
];

interface Step4Props {
  selectedLevel: string;
  onSelectLevel: (level: string) => void;
}

export const Step4Experience: React.FC<Step4Props> = ({ selectedLevel, onSelectLevel }) => {
  return (
    <View style={styles.container}>
      {EXPERIENCE_OPTIONS.map((item) => {
        const isSelected = selectedLevel === item.label;

        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.card, isSelected ? styles.cardSelected : null]}
            onPress={() => onSelectLevel(item.label)}
            activeOpacity={0.8}
          >
            <View style={styles.row}>
              <Text style={[styles.label, isSelected ? styles.labelSelected : null]}>
                {item.label}
              </Text>

              <View style={[styles.radio, isSelected ? styles.radioSelected : null]}>
                {isSelected ? <Check size={14} color="#FFFFFF" /> : null}
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingVertical: 18,
    paddingHorizontal: 20,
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 16,
    color: '#0F172A',
  },
  labelSelected: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#6D28D9',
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
});
