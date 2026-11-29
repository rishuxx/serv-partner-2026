import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, Alert, LogBox } from 'react-native';

LogBox.ignoreAllLogs(true);
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  useFonts,
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_600SemiBold,
  Lexend_700Bold,
  Lexend_800ExtraBold,
} from '@expo-google-fonts/lexend';

import { PartnerColors, ServenticaTokens } from './src/theme/colors';
import { AuthProvider, usePartnerAuth } from './src/context/AuthContext';
import { PartnerWelcomeScreen } from './src/screens/PartnerWelcomeScreen';
import { PartnerLoginScreen } from './src/screens/PartnerLoginScreen';
import { PartnerOtpScreen } from './src/screens/PartnerOtpScreen';
import { PartnerOnboardingScreen } from './src/screens/PartnerOnboardingScreen';
import { PartnerApplicationStatusScreen } from './src/screens/PartnerApplicationStatusScreen';
import { PartnerDashboardScreen } from './src/screens/PartnerDashboardScreen';
import { PartnerEarningsScreen } from './src/screens/PartnerEarningsScreen';
import { PartnerTaskHistoryScreen } from './src/screens/PartnerTaskHistoryScreen';
import { PartnerProfileScreen } from './src/screens/PartnerProfileScreen';
import { PartnerBottomTabs, PartnerTabKey } from './src/components/navigation/PartnerBottomTabs';

import { IncomingOfferModal } from './src/components/dispatch/IncomingOfferModal';
import { dispatchService, LiveDispatchOffer } from './src/services/dispatch.service';

type UnauthStep = 'WELCOME' | 'LOGIN' | 'REGISTER_PHONE' | 'OTP';

function AuthenticatedMainContainer() {
  const [activeTab, setActiveTab] = useState<PartnerTabKey>('RADAR');

  const [offers, setOffers] = useState<LiveDispatchOffer[]>([]);
  const [responding, setResponding] = useState(false);
  const [radarVersion, setRadarVersion] = useState(0);
  const offer = offers[0];

  useEffect(() => dispatchService.subscribe(setOffers), []);

  const respond = async (requestId: string, accept: boolean) => {
    setResponding(true);
    try {
      const result = accept
        ? await dispatchService.acceptOffer(requestId)
        : await dispatchService.rejectOffer(requestId);
      if (!result.success) {
        Alert.alert('Offer unavailable', result.error ?? 'Refresh and try again.');
      } else if (accept) {
        setRadarVersion((version) => version + 1);
        setActiveTab('RADAR');
      }
    } finally {
      setResponding(false);
    }
  };

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'RADAR':
        return <PartnerDashboardScreen key={radarVersion} onNavigateTab={(tab) => setActiveTab(tab)} />;
      case 'EARNINGS':
        return <PartnerEarningsScreen />;
      case 'TASKS':
        return <PartnerTaskHistoryScreen />;
      case 'ACCOUNT':
        return <PartnerProfileScreen />;
      default:
        return <PartnerDashboardScreen key={radarVersion} onNavigateTab={(tab) => setActiveTab(tab)} />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.screenWrapper}>{renderActiveScreen()}</View>
      <PartnerBottomTabs currentTab={activeTab} onSelectTab={setActiveTab} />
      {offer && (
        <IncomingOfferModal
          key={`${offer.id}:${offer.wave_number}`}
          visible
          offer={offer}
          onAccept={(id) => respond(id, true)}
          onReject={(id) => respond(id, false)}
          isAccepting={responding}
        />
      )}
    </View>
  );
}

function RootNavigator() {
  const { authState, refreshProfile } = usePartnerAuth();
  const [unauthStep, setUnauthStep] = useState<UnauthStep>('WELCOME');
  const [phoneForOtp, setPhoneForOtp] = useState('');
  const [isRegistration, setIsRegistration] = useState(false);
  const [previewOnboarding, setPreviewOnboarding] = useState(false);
  const [devBypassHome, setDevBypassHome] = useState(false);

  if (authState === 'LOADING') {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={ServenticaTokens.colors.purplePrimary} />
        <Text style={styles.loadingText}>Connecting to Serventica Partner Network...</Text>
      </View>
    );
  }

  if (previewOnboarding || authState === 'ONBOARDING') {
    return (
      <PartnerOnboardingScreen
        onExit={() => {
          setPreviewOnboarding(false);
          setUnauthStep('WELCOME');
        }}
        onSubmitSuccess={() => {
          setPreviewOnboarding(false);
        }}
      />
    );
  }

  if (authState === 'UNAUTHENTICATED') {
    if (unauthStep === 'WELCOME') {
      return (
        <PartnerWelcomeScreen
          onLoginPress={() => {
            setIsRegistration(false);
            setUnauthStep('LOGIN');
          }}
          onRegisterPress={() => {
            setIsRegistration(true);
            setUnauthStep('REGISTER_PHONE');
          }}
        />
      );
    }

    if (unauthStep === 'LOGIN' || unauthStep === 'REGISTER_PHONE') {
      return (
        <PartnerLoginScreen
          isRegistrationFlow={unauthStep === 'REGISTER_PHONE'}
          onBackToWelcome={() => setUnauthStep('WELCOME')}
          onOtpRequested={(phone) => {
            setPhoneForOtp(phone);
            setUnauthStep('OTP');
          }}
        />
      );
    }

    if (unauthStep === 'OTP') {
      return (
        <PartnerOtpScreen
          phone={phoneForOtp}
          onBack={() => setUnauthStep(isRegistration ? 'REGISTER_PHONE' : 'LOGIN')}
          onVerificationSuccess={() => {
            if (isRegistration) {
              setPreviewOnboarding(true);
            }
          }}
        />
      );
    }
  }

  if (devBypassHome) {
    return <AuthenticatedMainContainer />;
  }

  if (authState === 'PENDING_APPROVAL') {
    return (
      <PartnerApplicationStatusScreen
        onEditApplication={() => {
          setPreviewOnboarding(true);
        }}
        onProceedToHome={() => {
          setDevBypassHome(true);
          void refreshProfile();
        }}
      />
    );
  }

  return <AuthenticatedMainContainer />;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_600SemiBold,
    Lexend_700Bold,
    Lexend_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={ServenticaTokens.colors.purplePrimary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ServenticaTokens.colors.background,
  },
  screenWrapper: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: PartnerColors.textSecondary,
    marginTop: 14,
  },
});
