import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
  Linking,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { ServenticaTokens } from '../theme/colors';
import { usePartnerAuth } from '../context/AuthContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Crisp 4-Color Google Vector (Identical to Customer App)
const GoogleLogoSvg: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <Path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.37 7.33 24 12 24z"
    />
    <Path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.97 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
    />
    <Path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.63 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </Svg>
);

interface PartnerLoginScreenProps {
  onOtpRequested: (phone: string) => void;
  onBackToWelcome?: () => void;
  onOpenTerms?: () => void;
  onOpenPrivacy?: () => void;
  isRegistrationFlow?: boolean;
}

export const PartnerLoginScreen: React.FC<PartnerLoginScreenProps> = ({
  onOtpRequested,
  onBackToWelcome,
  onOpenTerms,
  onOpenPrivacy,
  isRegistrationFlow = false,
}) => {
  const { sendOtp, devDemoLogin } = usePartnerAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [devClicks, setDevClicks] = useState(0);

  const cleanDigits = phoneNumber.replace(/\D/g, '');
  const isValidPhone = cleanDigits.length === 10;

  const handlePhoneChange = (val: string) => {
    setErrorMessage(null);
    const cleaned = val.replace(/\D/g, '');
    if (cleaned.length <= 10) {
      setPhoneNumber(cleaned);
    }
  };

  const handleSendOtp = async () => {
    if (loading) return;
    if (cleanDigits.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number');
      return;
    }

    setErrorMessage(null);
    setLoading(true);
    const res = await sendOtp(cleanDigits);
    setLoading(false);

    if (res.success) {
      onOtpRequested(cleanDigits);
    } else {
      setErrorMessage(res.error || 'Failed to send OTP. Please try again.');
    }
  };

  const handleGoogleLogin = () => {
    // Graceful feedback for Google Auth
    setErrorMessage('Google Sign-In will be enabled via your verified mobile phone.');
  };

  // Hidden developer bypass: Only available in __DEV__ and activated by 5 taps on the logo
  const handleSecretDevTap = () => {
    if (!__DEV__) return;
    const next = devClicks + 1;
    setDevClicks(next);
    if (next >= 5) {
      setDevClicks(0);
      void devDemoLogin('rajesh');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Top Hero Banner with Lexend Typography and Ambient Glow */}
      <View style={styles.heroBanner}>
        <View style={styles.ambientGlow} />

        <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
          <View style={styles.topBar}>
            {onBackToWelcome && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={onBackToWelcome}
                activeOpacity={0.7}
              >
                <ArrowLeft size={22} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={1}
              onPress={handleSecretDevTap}
              style={styles.brandGroup}
            >
              <Text style={styles.brandTitle}>Serventica<Text style={styles.brandDot}>.</Text></Text>
              <View style={styles.partnerBadge}>
                <Text style={styles.partnerBadgeText}>PARTNER</Text>
              </View>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      {/* Clean White Bottom Authentication Sheet */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrapper}
      >
        <ScrollView
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          {/* Sheet Handle */}
          <View style={styles.handleContainer}>
            <View style={styles.dragHandle} />
          </View>

          {/* Heading and Subtitle */}
          <Text style={styles.cardTitle}>
            {isRegistrationFlow ? 'Verify Mobile Number' : 'Welcome Back'}
          </Text>
          <Text style={styles.cardSubtitle}>
            {isRegistrationFlow
              ? 'Enter your mobile number to begin partner registration'
              : 'Enter your mobile number to access your partner account'}
          </Text>

          {/* Phone Input Box (Matching Customer App) */}
          <View
            style={[
              styles.inputContainer,
              isFocused && styles.inputFocused,
              errorMessage ? styles.inputError : null,
            ]}
          >
            <View style={styles.countryBadge}>
              <Text style={styles.flagEmoji}>🇮🇳</Text>
              <Text style={styles.countryCode}>+91</Text>
              <View style={styles.countryDivider} />
            </View>

            <TextInput
              style={styles.phoneInput}
              placeholder="Enter your phone number"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={10}
              value={phoneNumber}
              onChangeText={handlePhoneChange}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              editable={!loading}
              autoFocus={true}
            />
          </View>

          {/* Error Message */}
          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          {/* Primary Action Button: [CONTINUE] */}
          <TouchableOpacity
            style={[
              styles.continueButton,
              (!isValidPhone || loading) && styles.continueButtonDisabled,
            ]}
            onPress={handleSendOtp}
            disabled={!isValidPhone || loading}
            activeOpacity={0.88}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.buttonContentRow}>
                <Text style={styles.continueButtonText}>CONTINUE</Text>
                <ArrowRight size={18} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>

          {/* OR Divider */}
          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.orLine} />
          </View>

          {/* Google Authentication (Matching Customer App) */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={styles.googleBtn}
              activeOpacity={0.82}
              onPress={handleGoogleLogin}
              disabled={loading}
            >
              <GoogleLogoSvg size={20} />
              <Text style={styles.googleBtnText}>CONTINUE WITH GOOGLE</Text>
            </TouchableOpacity>
          </View>

          {/* Legal Notice */}
          <Text style={styles.legalNotice}>
            By continuing, you agree to our{' '}
            <Text
              style={styles.legalLink}
              onPress={onOpenTerms || (() => Linking.openURL('https://serventica.in/terms'))}
            >
              Terms of Service
            </Text>{' '}
            and{' '}
            <Text
              style={styles.legalLink}
              onPress={onOpenPrivacy || (() => Linking.openURL('https://serventica.in/privacy'))}
            >
              Privacy Policy
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2E1065',
  },
  heroBanner: {
    height: SCREEN_WIDTH * 0.58,
    backgroundColor: '#3B0764',
    position: 'relative',
    overflow: 'hidden',
  },
  ambientGlow: {
    position: 'absolute',
    top: -SCREEN_WIDTH * 0.3,
    right: -SCREEN_WIDTH * 0.2,
    width: SCREEN_WIDTH * 1.2,
    height: SCREEN_WIDTH * 1.2,
    borderRadius: SCREEN_WIDTH * 0.6,
    backgroundColor: '#6D28D9',
    opacity: 0.35,
  },
  topSafeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 12 : 6,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 24,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  brandDot: {
    color: '#F59E0B',
  },
  partnerBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  partnerBadgeText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 10,
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  sheetWrapper: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 12,
  },
  sheetContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
  },
  handleContainer: {
    paddingTop: 4,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  cardTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 24,
    color: '#0F172A',
    marginBottom: 6,
  },
  cardSubtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 14,
    color: '#64748B',
    marginBottom: 24,
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 54,
    paddingHorizontal: 12,
  },
  inputFocused: {
    borderColor: '#7C3AED',
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  countryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  flagEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  countryCode: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#0F172A',
  },
  countryDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#CBD5E1',
    marginLeft: 10,
  },
  phoneInput: {
    flex: 1,
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 16,
    color: '#0F172A',
    paddingLeft: 10,
    height: '100%',
  },
  errorText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 12,
    color: '#EF4444',
    marginTop: 8,
    marginLeft: 4,
  },
  continueButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  continueButtonDisabled: {
    backgroundColor: '#C4B5FD',
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  continueButtonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 12,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  orText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: '#94A3B8',
    letterSpacing: 1,
  },
  socialRow: {
    alignItems: 'center',
    marginBottom: 24,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: 50,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  googleBtnText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#334155',
    letterSpacing: 0.5,
  },
  legalNotice: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
  },
  legalLink: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#D97706',
  },
});
