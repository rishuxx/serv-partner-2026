import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { KeyRound, ShieldCheck, AlertCircle, X } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';
import { dispatchService } from '../../services/dispatch.service';
import { alertService } from '../../services/alert.service';

interface DoorstepOtpModalProps {
  visible: boolean;
  bookingId: string;
  bookingNumber?: string;
  customerName?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const DoorstepOtpModal: React.FC<DoorstepOtpModalProps> = ({
  visible,
  bookingId,
  bookingNumber,
  customerName = 'Customer',
  onClose,
  onSuccess,
}) => {
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const inputRef = useRef<any>(null);

  useEffect(() => {
    if (visible) {
      setOtp('');
      setErrorMessage(null);
      setAttemptsLeft(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 250);
    }
  }, [visible]);

  const handleVerify = async (codeToVerify: string) => {
    const cleanCode = codeToVerify.trim();
    if (cleanCode.length !== 4) {
      setErrorMessage('Please enter all 4 digits of the start code.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage(null);

    try {
      const res = await dispatchService.verifyDoorstepOtp(bookingId, cleanCode);

      if (res.success) {
        alertService.triggerSuccessNotification();
        onSuccess();
      } else {
        alertService.triggerWarningNotification();
        setErrorMessage(res.message || 'Incorrect 4-digit code. Please verify with customer.');
        if (typeof res.attemptsLeft === 'number') {
          setAttemptsLeft(res.attemptsLeft);
        }
        setOtp('');
        inputRef.current?.focus();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Verification network error. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleOtpChange = (val: string) => {
    // Only accept numeric characters up to 4 digits
    const cleaned = val.replace(/[^0-9]/g, '').slice(0, 4);
    setOtp(cleaned);
    setErrorMessage(null);

    // Auto verify when 4 digits are completed
    if (cleaned.length === 4) {
      handleVerify(cleaned);
    }
  };

  const digits = [0, 1, 2, 3].map((idx) => otp[idx] || '');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardContainer}
          >
            <View style={styles.modalCard}>
              {/* CLOSE BUTTON */}
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                disabled={isVerifying}
                activeOpacity={0.7}
              >
                <X size={20} color={ServenticaTokens.colors.textMuted} />
              </TouchableOpacity>

              {/* ICON HEADER */}
              <View style={styles.iconCircle}>
                <KeyRound size={28} color="#7C3AED" strokeWidth={2.4} />
              </View>

              {/* TITLE & DESCRIPTION */}
              <Text style={styles.title}>Enter Doorstep Start Code</Text>
              <Text style={styles.subtitle}>
                Ask {customerName} for the 4-digit verification code displayed on their app.
              </Text>

              {bookingNumber ? (
                <View style={styles.bookingBadge}>
                  <Text style={styles.bookingBadgeText}>Order #{bookingNumber}</Text>
                </View>
              ) : null}

              {/* 4 DIGIT INPUT BOXES WITH OVERLAY TEXTINPUT */}
              <View style={styles.inputWrapper}>
                <View style={styles.digitsContainer} pointerEvents="none">
                  {digits.map((digit, index) => {
                    const isCurrent = otp.length === index;
                    const isFilled = digit.length > 0;
                    return (
                      <View
                        key={index}
                        style={[
                          styles.digitBox,
                          isCurrent && styles.digitBoxActive,
                          isFilled && styles.digitBoxFilled,
                          Boolean(errorMessage) && styles.digitBoxError,
                        ]}
                      >
                        <Text style={[styles.digitText, isFilled && styles.digitTextFilled]}>
                          {digit}
                        </Text>
                      </View>
                    );
                  })}
                </View>
                <TextInput
                  ref={inputRef}
                  value={otp}
                  onChangeText={handleOtpChange}
                  keyboardType="number-pad"
                  maxLength={4}
                  style={styles.realInputOverlay}
                  autoFocus
                  editable={!isVerifying}
                />
              </View>

              {/* ERROR BANNER */}
              {errorMessage ? (
                <View style={styles.errorContainer}>
                  <AlertCircle size={15} color="#DC2626" />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {/* ATTEMPTS REMAINING ADVISORY */}
              {attemptsLeft !== null ? (
                <Text style={styles.attemptsText}>
                  {attemptsLeft} verification {attemptsLeft === 1 ? 'attempt' : 'attempts'} remaining
                </Text>
              ) : null}

              {/* VERIFICATION BUTTON */}
              <TouchableOpacity
                style={[
                  styles.verifyBtn,
                  (otp.length < 4 || isVerifying) && styles.verifyBtnDisabled,
                ]}
                onPress={() => handleVerify(otp)}
                disabled={otp.length < 4 || isVerifying}
                activeOpacity={0.85}
              >
                {isVerifying ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <ShieldCheck size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.verifyBtnText}>VERIFY & BEGIN SERVICE</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* SECURITY NOTE */}
              <Text style={styles.footerNote}>
                🔒 Verification ensures official work authorization and starts the service timer.
              </Text>
            </View>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  keyboardContainer: {
    width: '100%',
    maxWidth: 380,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
    position: 'relative',
    width: '100%',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#EDE9FE',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  bookingBadge: {
    backgroundColor: '#FEF9C3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  bookingBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  digitsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 22,
    width: '100%',
  },
  digitBox: {
    width: 58,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitBoxActive: {
    borderColor: '#7C3AED',
    backgroundColor: '#F5F3FF',
  },
  digitBoxFilled: {
    borderColor: '#7C3AED',
    backgroundColor: '#F5F3FF',
  },
  digitBoxError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  digitText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#94A3B8',
  },
  digitTextFilled: {
    color: '#7C3AED',
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
    marginBottom: 16,
  },
  realInputOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.01,
    color: 'transparent',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 12,
    width: '100%',
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
    fontWeight: '500',
    flex: 1,
  },
  attemptsText: {
    fontSize: 12,
    color: '#D97706',
    fontWeight: '600',
    marginBottom: 14,
  },
  verifyBtn: {
    backgroundColor: '#0D8320',
    width: '100%',
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D8320',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  verifyBtnDisabled: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
    elevation: 0,
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerNote: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 15,
  },
});
