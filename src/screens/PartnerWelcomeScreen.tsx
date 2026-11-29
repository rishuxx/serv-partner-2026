import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Image,
  Linking,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ServenticaTokens } from '../theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Configurable asset reference with graceful fallback
// The final partner image can be dropped in here
const PARTNER_HERO_IMAGE = null; // e.g. require('../../assets/partner_hero.webp')

interface PartnerWelcomeScreenProps {
  onLoginPress: () => void;
  onRegisterPress: () => void;
  onOpenTerms?: () => void;
  onOpenPrivacy?: () => void;
}

export const PartnerWelcomeScreen: React.FC<PartnerWelcomeScreenProps> = ({
  onLoginPress,
  onRegisterPress,
  onOpenTerms,
  onOpenPrivacy,
}) => {
  const handleOpenTerms = () => {
    if (onOpenTerms) {
      onOpenTerms();
    } else {
      Linking.openURL('https://serventica.in/terms').catch(() => {});
    }
  };

  const handleOpenPrivacy = () => {
    if (onOpenPrivacy) {
      onOpenPrivacy();
    } else {
      Linking.openURL('https://serventica.in/privacy').catch(() => {});
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Hero Visual Area: Image or Graceful Royal Purple Fallback */}
      <View style={styles.heroContainer}>
        {PARTNER_HERO_IMAGE ? (
          <Image
            source={PARTNER_HERO_IMAGE}
            style={styles.heroImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.heroFallback}>
            {/* Ambient Background Circles */}
            <View style={styles.ambientGlowPrimary} />
            <View style={styles.ambientGlowSecondary} />
          </View>
        )}

        {/* Top Header with Serventica Logo */}
        <SafeAreaView style={styles.topSafeArea} edges={['top', 'left', 'right']}>
          <View style={styles.topBar}>
            <View style={styles.logoRow}>
              <Text style={styles.logoText}>Serventica<Text style={styles.logoDot}>.</Text></Text>
              <View style={styles.partnerPill}>
                <Text style={styles.partnerPillText}>PARTNER</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* Clean White Bottom Authentication Sheet */}
      <View style={styles.bottomSheet}>
        {/* Title */}
        <Text style={styles.sheetTitle}>Work with Serventica</Text>
        <Text style={styles.sheetSubtitle}>
          Join thousands of certified professionals delivering reliable services.
        </Text>

        {/* Primary Action: LOGIN */}
        <TouchableOpacity
          style={styles.loginButton}
          onPress={onLoginPress}
          activeOpacity={0.88}
        >
          <Text style={styles.loginButtonText}>LOGIN</Text>
        </TouchableOpacity>

        {/* Secondary Action: REGISTER AS NEW PARTNER */}
        <TouchableOpacity
          style={styles.registerButton}
          onPress={onRegisterPress}
          activeOpacity={0.88}
        >
          <Text style={styles.registerButtonText}>REGISTER AS NEW PARTNER</Text>
        </TouchableOpacity>

        {/* Small Footer: Terms & Privacy */}
        <View style={styles.footerRow}>
          <Text style={styles.footerLink} onPress={handleOpenTerms}>
            Terms of Service
          </Text>
          <Text style={styles.footerBullet}>·</Text>
          <Text style={styles.footerLink} onPress={handleOpenPrivacy}>
            Privacy Policy
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2E1065', // Deep Royal Obsidian Purple
  },
  heroContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#2E1065',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroFallback: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#3B0764',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientGlowPrimary: {
    position: 'absolute',
    top: -SCREEN_WIDTH * 0.2,
    right: -SCREEN_WIDTH * 0.2,
    width: SCREEN_WIDTH * 1.1,
    height: SCREEN_WIDTH * 1.1,
    borderRadius: SCREEN_WIDTH * 0.55,
    backgroundColor: '#6D28D9',
    opacity: 0.35,
  },
  ambientGlowSecondary: {
    position: 'absolute',
    bottom: -SCREEN_WIDTH * 0.1,
    left: -SCREEN_WIDTH * 0.2,
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_WIDTH * 0.9,
    borderRadius: SCREEN_WIDTH * 0.45,
    backgroundColor: '#7C3AED',
    opacity: 0.25,
  },
  topSafeArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBar: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 16 : 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoText: {
    fontFamily: 'Lexend_800ExtraBold',
    fontSize: 28,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  logoDot: {
    color: '#F59E0B', // Serventica Gold Dot
  },
  partnerPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  partnerPillText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 11,
    color: '#FFFFFF',
    letterSpacing: 1.2,
  },
  bottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 12,
  },
  sheetTitle: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 24,
    color: '#0F172A',
    marginBottom: 6,
  },
  sheetSubtitle: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 14,
    color: '#64748B',
    marginBottom: 26,
    lineHeight: 20,
  },
  loginButton: {
    backgroundColor: '#7C3AED', // Premium Serventica Violet Purple
    borderRadius: 16,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  loginButtonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  registerButton: {
    backgroundColor: '#FAF8FF',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    borderRadius: 16,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  registerButtonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 15,
    color: '#7C3AED',
    letterSpacing: 0.6,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  footerLink: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#64748B',
  },
  footerBullet: {
    fontSize: 14,
    color: '#94A3B8',
  },
});
