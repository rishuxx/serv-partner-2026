import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react-native';
import { ServenticaTokens } from '../theme/colors';
import { usePartnerAuth } from '../context/AuthContext';

interface PartnerOtpScreenProps {
  phone: string;
  onBack: () => void;
  onVerificationSuccess?: () => void;
}

export const PartnerOtpScreen: React.FC<PartnerOtpScreenProps> = ({
  phone,
  onBack,
  onVerificationSuccess,
}) => {
  const { verifyOtp, sendOtp } = usePartnerAuth();
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<any>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (countdown > 0) {
      timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const handleVerify = async (codeToVerify?: string) => {
    const code = codeToVerify || otpCode;
    if (code.length < 6) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setErrorMessage(null);
    setLoading(true);
    const res = await verifyOtp(phone, code);
    setLoading(false);

    if (res.success) {
      onVerificationSuccess?.();
    } else {
      setErrorMessage(res.error || 'Invalid verification code. Please check and try again.');
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    const res = await sendOtp(phone);
    setResending(false);
    if (res.success) {
      setCountdown(30);
      setErrorMessage(null);
    } else {
      setErrorMessage('Failed to resend code. Please wait a moment and try again.');
    }
  };

  const handleCodeChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 6);
    setOtpCode(cleaned);
    if (errorMessage) setErrorMessage(null);
    if (cleaned.length === 6) {
      void handleVerify(cleaned);
    }
  };

  const renderOtpBoxes = () => {
    const boxes = [];
    for (let i = 0; i < 6; i++) {
      const digit = otpCode[i] || '';
      const isFocused = otpCode.length === i;

      boxes.push(
        <View
          key={i}
          style={[
            styles.otpBox,
            digit ? styles.otpBoxFilled : null,
            isFocused ? styles.otpBoxFocused : null,
          ]}
        >
          <Text style={styles.otpBoxDigit}>{digit}</Text>
        </View>
      );
    }
    return boxes;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.content}>
          {/* Top Back Action */}
          <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
            <ArrowLeft size={22} color="#0F172A" />
          </TouchableOpacity>

          {/* Header Title */}
          <Text style={styles.title}>Verify Your Number</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to{' '}
            <Text style={styles.phoneHighlight}>+91 {phone}</Text>
          </Text>

          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.changeNumberRow}>
            <Text style={styles.changeNumberText}>Change phone number</Text>
          </TouchableOpacity>

          {/* 6 Individual Clean Boxes */}
          <Pressable
            style={styles.otpBoxesRow}
            onPress={() => inputRef.current?.focus()}
          >
            {renderOtpBoxes()}
          </Pressable>

          {/* Hidden Real TextInput */}
          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            value={otpCode}
            onChangeText={handleCodeChange}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus={true}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            editable={!loading}
          />

          {/* Error Message */}
          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          {/* Verify Button */}
          <TouchableOpacity
            style={[
              styles.verifyButton,
              (otpCode.length < 6 || loading) && styles.verifyButtonDisabled,
            ]}
            onPress={() => handleVerify()}
            disabled={otpCode.length < 6 || loading}
            activeOpacity={0.88}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.buttonContentRow}>
                <Text style={styles.verifyButtonText}>VERIFY & CONTINUE</Text>
                <ArrowRight size={18} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>

          {/* Resend Action */}
          <View style={styles.resendContainer}>
            {countdown > 0 ? (
              <Text style={styles.timerText}>
                Resend code in <Text style={styles.timerBold}>{countdown}s</Text>
              </Text>
            ) : (
              <TouchableOpacity
                onPress={handleResend}
                disabled={resending}
                style={styles.resendButton}
                activeOpacity={0.7}
              >
                {resending ? (
                  <ActivityIndicator size="small" color="#7C3AED" />
                ) : (
                  <View style={styles.resendRow}>
                    <RefreshCw size={14} color="#7C3AED" />
                    <Text style={styles.resendText}>Resend OTP</Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Security Assurance */}
          <View style={styles.securityFooter}>
            <ShieldCheck size={16} color="#10B981" />
            <Text style={styles.securityText}>
              Encrypted partner authentication
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF8FF',
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 26,
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
    marginBottom: 6,
  },
  phoneHighlight: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#0F172A',
  },
  changeNumberRow: {
    marginBottom: 28,
  },
  changeNumberText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#7C3AED',
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  otpBoxFilled: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF8FF',
  },
  otpBoxFocused: {
    borderColor: '#7C3AED',
    borderWidth: 2,
  },
  otpBoxDigit: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 22,
    color: '#0F172A',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  errorText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#EF4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  verifyButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 8,
  },
  verifyButtonDisabled: {
    backgroundColor: '#C4B5FD',
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verifyButtonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  timerText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 14,
    color: '#64748B',
  },
  timerBold: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#0F172A',
  },
  resendButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resendText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#7C3AED',
  },
  securityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 'auto',
    paddingBottom: 24,
  },
  securityText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: '#64748B',
  },
});
