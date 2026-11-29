import React from 'react';
import { StyleSheet, View, Text, TextInput } from 'react-native';
import { ShieldCheck, Lock } from 'lucide-react-native';

interface Step8Props {
  accountHolderName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  ifscCode: string;
  onChangeHolderName: (val: string) => void;
  onChangeAccountNumber: (val: string) => void;
  onChangeConfirmNumber: (val: string) => void;
  onChangeIfscCode: (val: string) => void;
  accountMatchError?: string | null;
  ifscError?: string | null;
}

export const Step8PaymentDetails: React.FC<Step8Props> = ({
  accountHolderName,
  accountNumber,
  confirmAccountNumber,
  ifscCode,
  onChangeHolderName,
  onChangeAccountNumber,
  onChangeConfirmNumber,
  onChangeIfscCode,
  accountMatchError,
  ifscError,
}) => {
  return (
    <View style={styles.container}>
      {/* 1. Account Holder Name */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Account Holder Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Name as registered with bank"
          placeholderTextColor="#94A3B8"
          value={accountHolderName}
          onChangeText={onChangeHolderName}
          autoCapitalize="words"
        />
      </View>

      {/* 2. Bank Account Number */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Bank Account Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter 9 to 18-digit account number"
          placeholderTextColor="#94A3B8"
          keyboardType="number-pad"
          maxLength={18}
          value={accountNumber}
          onChangeText={(val) => onChangeAccountNumber(val.replace(/\D/g, ''))}
          secureTextEntry={false}
        />
      </View>

      {/* 3. Confirm Bank Account Number */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Confirm Account Number</Text>
        <TextInput
          style={[styles.input, accountMatchError ? styles.inputError : null]}
          placeholder="Re-enter account number"
          placeholderTextColor="#94A3B8"
          keyboardType="number-pad"
          maxLength={18}
          value={confirmAccountNumber}
          onChangeText={(val) => onChangeConfirmNumber(val.replace(/\D/g, ''))}
        />
        {accountMatchError ? <Text style={styles.fieldError}>{accountMatchError}</Text> : null}
      </View>

      {/* 4. Bank IFSC Code */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>IFSC Code</Text>
        <TextInput
          style={[styles.input, ifscError ? styles.inputError : null]}
          placeholder="e.g. HDFC0000123"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
          maxLength={11}
          value={ifscCode}
          onChangeText={(val) => onChangeIfscCode(val.toUpperCase().trim())}
        />
        {ifscError ? <Text style={styles.fieldError}>{ifscError}</Text> : null}
      </View>

      {/* Security Reassurance */}
      <View style={styles.securityBox}>
        <Lock size={16} color="#059669" />
        <Text style={styles.securityText}>
          Payouts are processed weekly via automated IMPS bank transfer. Account details are encrypted end-to-end.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#0F172A',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 16,
    fontFamily: 'Lexend_500Medium',
    fontSize: 15,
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
  securityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 14,
    marginTop: 6,
  },
  securityText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#166534',
    flex: 1,
    lineHeight: 18,
  },
});
