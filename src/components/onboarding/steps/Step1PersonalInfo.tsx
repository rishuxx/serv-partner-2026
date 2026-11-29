import React from 'react';
import { StyleSheet, View, Text, TextInput } from 'react-native';

interface Step1Props {
  firstName: string;
  lastName: string;
  onChangeFirstName: (val: string) => void;
  onChangeLastName: (val: string) => void;
  firstNameError?: string | null;
  lastNameError?: string | null;
}

export const Step1PersonalInfo: React.FC<Step1Props> = ({
  firstName,
  lastName,
  onChangeFirstName,
  onChangeLastName,
  firstNameError,
  lastNameError,
}) => {
  return (
    <View style={styles.container}>
      {/* First Name Field */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>First Name</Text>
        <TextInput
          style={[styles.input, firstNameError ? styles.inputError : null]}
          placeholder="e.g. Rajesh"
          placeholderTextColor="#94A3B8"
          value={firstName}
          onChangeText={onChangeFirstName}
          autoCapitalize="words"
          autoCorrect={false}
          autoFocus={true}
        />
        {firstNameError ? <Text style={styles.fieldError}>{firstNameError}</Text> : null}
      </View>

      {/* Last Name Field */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Last Name</Text>
        <TextInput
          style={[styles.input, lastNameError ? styles.inputError : null]}
          placeholder="e.g. Kumar"
          placeholderTextColor="#94A3B8"
          value={lastName}
          onChangeText={onChangeLastName}
          autoCapitalize="words"
          autoCorrect={false}
        />
        {lastNameError ? <Text style={styles.fieldError}>{lastNameError}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#0F172A',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    height: 54,
    paddingHorizontal: 16,
    fontFamily: 'Lexend_500Medium',
    fontSize: 16,
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  fieldError: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#EF4444',
    marginLeft: 4,
  },
});
