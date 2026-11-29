import React, { createContext, useContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { partnerAuthService } from '../services/auth.service';
import {
  ProfessionalProfile,
  PartnerDutyStatus,
  BaseLocationInfo,
  VehicleInfo,
} from '../types/partner.types';
import { onboardingService } from '../services/onboarding.service';
import { onboardingDraftService } from '../services/onboarding-draft.service';
import { presenceService } from '../services/presence.service';
import { dispatchService } from '../services/dispatch.service';
import * as Location from 'expo-location';

export type AuthFlowState =
  | 'LOADING'
  | 'UNAUTHENTICATED'
  | 'ONBOARDING'
  | 'PENDING_APPROVAL'
  | 'AUTHENTICATED';

interface AuthContextType {
  authState: AuthFlowState;
  user: any | null;
  profile: ProfessionalProfile | null;
  dutyStatus: PartnerDutyStatus;
  isDutyLoading: boolean;
  sendOtp: (phone: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (phone: string, token: string) => Promise<{ success: boolean; error?: string }>;
  submitDeepOnboarding: (data: {
    fullName: string;
    emergencyPhone?: string;
    skills: string[];
    baseLocation: BaseLocationInfo;
    vehicle: VehicleInfo;
    experienceYears?: number;
  }) => Promise<{ success: boolean; error?: string }>;
  toggleDuty: () => Promise<void>;
  devDemoLogin: (partnerChoice?: 'kushi' | 'rajesh') => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: {
    fullName?: string;
    phone?: string;
    category?: string;
    skills?: string[];
    baseLocation?: BaseLocationInfo;
    serviceRadiusKm?: number;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DUTY_STATUS_KEY = '@serventica_partner_duty_status';
const PARTNER_SESSION_KEY = '@serventica_partner_active_session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthFlowState>('LOADING');
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [dutyStatus, setDutyStatus] = useState<PartnerDutyStatus>('OFFLINE');
  const [isDutyLoading, setIsDutyLoading] = useState(false);

  const checkSession = async () => {
    try {
      // 1. Check for active persistent partner session (covers test OTP numbers and returning partners)
      const cachedSessionRaw = await AsyncStorage.getItem(PARTNER_SESSION_KEY);
      if (cachedSessionRaw) {
        try {
          const cached = JSON.parse(cachedSessionRaw);
          if (cached?.user) {
            setUser(cached.user);
            if (cached.profile) {
              setProfile(cached.profile);
              const isApproved =
                cached.profile.is_verified ||
                cached.profile.onboarding_status === 'APPROVED';
              setAuthState(isApproved ? 'AUTHENTICATED' : 'PENDING_APPROVAL');

              const savedDuty = (await AsyncStorage.getItem(DUTY_STATUS_KEY)) as PartnerDutyStatus;
              const effectiveDuty = savedDuty === 'AVAILABLE' ? 'AVAILABLE' : 'OFFLINE';
              setDutyStatus(effectiveDuty);
              dispatchService.initialize(cached.profile.id);
              presenceService.initialize(cached.profile.id, effectiveDuty);
            }
            // Background sync with database without blocking or resetting auth state
            void loadPartnerProfile(cached.user.id, cached.user.phone);
            return;
          }
        } catch (parseErr) {
          console.warn('Failed parsing cached partner session:', parseErr);
        }
      }

      // 2. Fall back to saved demo session if available
      const demoRaw = await AsyncStorage.getItem('@serventica_demo_partner');
      if (demoRaw) {
        try {
          const { user: demoUser, profile: demoProfile } = JSON.parse(demoRaw);
          setUser(demoUser);
          setProfile(demoProfile);
          const savedDuty = (await AsyncStorage.getItem(DUTY_STATUS_KEY)) as PartnerDutyStatus;
          const effectiveDuty = savedDuty === 'AVAILABLE' ? 'AVAILABLE' : 'OFFLINE';
          setDutyStatus(effectiveDuty);
          setAuthState('AUTHENTICATED');
          dispatchService.initialize(demoProfile.id);
          presenceService.initialize(demoProfile.id, effectiveDuty);
          return;
        } catch (e) {
          console.warn('Failed to parse cached demo session:', e);
        }
      }

      // 3. Fall back to Supabase auth session
      const sessionPromise = supabase.auth.getSession();
      const timeoutPromise = new Promise<{ data: { session: null } }>((resolve) =>
        setTimeout(() => resolve({ data: { session: null } }), 3500)
      );
      const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]);
      if (session?.user) {
        setUser(session.user);
        await loadPartnerProfile(session.user.id, session.user.phone);
      } else {
        setAuthState('UNAUTHENTICATED');
      }
    } catch (err) {
      console.warn('Session verification error:', err);
      setAuthState('UNAUTHENTICATED');
    }
  };

  const loadPartnerProfile = async (userId: string, userPhone?: string) => {
    const prof = await partnerAuthService.getPartnerProfile(userId, userPhone);
    if (!prof) {
      setProfile(null);
      // Check if user has an active or submitted onboarding draft in local storage
      const draft = await onboardingDraftService.getDraft();
      if (draft && (draft.status === 'SUBMITTED' || draft.status === 'UNDER_REVIEW')) {
        setAuthState('PENDING_APPROVAL');
      } else {
        setAuthState('ONBOARDING');
      }
    } else if (
      !prof.is_verified ||
      prof.onboarding_status === 'UNDER_REVIEW' ||
      prof.onboarding_status === 'ACTION_REQUIRED' ||
      prof.onboarding_status === 'TRAINING_REQUIRED' ||
      prof.onboarding_status === 'REJECTED' ||
      prof.onboarding_status === 'SUSPENDED'
    ) {
      setProfile(prof);
      setAuthState('PENDING_APPROVAL');
      // Persist active session with authoritative profile
      await AsyncStorage.setItem(
        PARTNER_SESSION_KEY,
        JSON.stringify({ user: { id: userId, phone: userPhone }, profile: prof })
      );
    } else {
      setProfile(prof);
      setAuthState('AUTHENTICATED');

      // Persist active session with authoritative approved profile
      await AsyncStorage.setItem(
        PARTNER_SESSION_KEY,
        JSON.stringify({ user: { id: userId, phone: userPhone }, profile: prof })
      );

      // 1. Check authoritative database presence session
      let restoredDuty: PartnerDutyStatus = 'OFFLINE';
      try {
        // Check local storage first
        const localDuty = await AsyncStorage.getItem(DUTY_STATUS_KEY);
        if (localDuty === 'AVAILABLE' || localDuty === 'BUSY') {
          restoredDuty = localDuty as PartnerDutyStatus;
        }

        // Authoritative presence overview check via SECURITY DEFINER RPC
        const { data: pros, error: rpcErr } = await supabase.rpc('rpc_get_professionals_presence_overview');
        if (!rpcErr && pros && Array.isArray(pros)) {
          const myPresence = pros.find((p: any) => p.id === prof.id);
          if (myPresence?.status === 'AVAILABLE' || myPresence?.status === 'BUSY') {
            restoredDuty = myPresence.status as PartnerDutyStatus;
            await AsyncStorage.setItem(DUTY_STATUS_KEY, restoredDuty);
          } else if (myPresence?.status === 'OFFLINE') {
            restoredDuty = 'OFFLINE';
            await AsyncStorage.setItem(DUTY_STATUS_KEY, 'OFFLINE');
          }
        }
      } catch (err) {
        console.warn('Error restoring partner duty session:', err);
      }

      setDutyStatus(restoredDuty);

      // Initialize dispatch listener & presence tracking with restored status
      dispatchService.initialize(prof.id);
      presenceService.initialize(prof.id, restoredDuty);
    }
  };

  // Initialize auth session
  useEffect(() => {
    const initialSessionCheck = setTimeout(() => { void checkSession(); }, 0);

    // Listen to Supabase auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      if (session?.user) {
        setUser(session.user);
        setTimeout(() => { void loadPartnerProfile(session.user.id, session.user.phone); }, 0);
      } else {
        // Guard: Do not wipe session if there is an active test/cached partner session or demo session
        const activePartnerSession = await AsyncStorage.getItem(PARTNER_SESSION_KEY);
        if (activePartnerSession) {
          return;
        }
        const demoRaw = await AsyncStorage.getItem('@serventica_demo_partner');
        if (demoRaw) {
          return;
        }

        dispatchService.destroy();
        presenceService.reset();
        setUser(null);
        setProfile(null);
        setDutyStatus('OFFLINE');
        setAuthState('UNAUTHENTICATED');
      }
    });

    return () => {
      clearTimeout(initialSessionCheck);
      authListener.subscription.unsubscribe();
    };
  }, []);

  const sendOtp = async (phone: string) => {
    return await partnerAuthService.sendOtp(phone);
  };

  const verifyOtp = async (phone: string, token: string) => {
    const res = await partnerAuthService.verifyOtp(phone, token);
    if (res.success && res.user) {
      setUser(res.user);
      // Persist active session immediately so app reloads preserve the authenticated partner
      await AsyncStorage.setItem(
        PARTNER_SESSION_KEY,
        JSON.stringify({ user: res.user, profile: null })
      );
      await loadPartnerProfile(res.user.id, phone);
      return { success: true };
    }
    return { success: false, error: res.error || 'Verification failed. Please check the OTP.' };
  };

  const submitDeepOnboarding = async (data: {
    fullName: string;
    emergencyPhone?: string;
    skills: string[];
    baseLocation: BaseLocationInfo;
    vehicle: VehicleInfo;
    experienceYears?: number;
  }) => {
    if (!user) return { success: false, error: 'User not authenticated' };
    const res = await onboardingService.submitDeepOnboarding({
      userId: user.id,
      phone: user.phone || '',
      ...data,
    });
    if (res.success && res.profile) {
      setProfile(res.profile);
      setAuthState(res.profile.is_verified ? 'AUTHENTICATED' : 'PENDING_APPROVAL');
      return { success: true };
    }
    return { success: false, error: res.error || 'Deep onboarding registration failed' };
  };

  const toggleDuty = async () => {
    if (isDutyLoading) return;

    // Strict Dispatch Eligibility Check: Only approved partners can go on duty
    const isApproved = profile?.is_verified || (profile?.onboarding_status === 'APPROVED');
    if (!isApproved) {
      if (__DEV__) {
        Alert.alert(
          'Dispatch Restricted (Dev Mode)',
          'This partner account is pending operational review. Would you like to simulate Admin/Ops Approval right now for testing?',
          [
            { text: 'Keep Restricted', style: 'cancel' },
            {
              text: '⚡ Simulate Approval',
              onPress: () => {
                if (profile) {
                  profile.is_verified = true;
                  profile.onboarding_status = 'APPROVED';
                }
                setTimeout(() => { void toggleDuty(); }, 100);
              },
            },
          ]
        );
        return;
      }

      Alert.alert(
        'Dispatch Restricted',
        'Your partner account is pending operational verification. Dispatch eligibility activates once approved.'
      );
      return;
    }

    const previousStatus = dutyStatus;
    const targetStatus: PartnerDutyStatus = dutyStatus === 'AVAILABLE' ? 'OFFLINE' : 'AVAILABLE';

    // 1. Instant optimistic update so the Switch immediately moves and stays in position
    setDutyStatus(targetStatus);
    setIsDutyLoading(true);

    try {
      await AsyncStorage.setItem(DUTY_STATUS_KEY, targetStatus);
      if (profile?.id) {
        const res = await presenceService.setDutyStatus(targetStatus, profile.id);
        if (!res.success) throw new Error(res.error || 'Failed to update partner duty status');
        setDutyStatus(res.status);
        await AsyncStorage.setItem(DUTY_STATUS_KEY, res.status);
      }
    } catch (err: any) {
      console.warn('Duty status sync issue:', err);
      // Revert if error
      setDutyStatus(previousStatus);
      await AsyncStorage.setItem(DUTY_STATUS_KEY, previousStatus);
      Alert.alert('Status Sync Failed', err?.message || 'Could not update status. Please try again.');
    } finally {
      setIsDutyLoading(false);
    }
  };

  /**
   * Fast Demo Login for instant multi-device testing (Kushi on Phone 1, Rajesh on Phone 2)
   */
  const devDemoLogin = async (partnerChoice: 'kushi' | 'rajesh' = 'kushi') => {
    const isRajesh = partnerChoice === 'rajesh';

    const mockUser = isRajesh
      ? {
          id: 'a0000000-0000-0000-0000-000000000001',
          phone: '+919876543210',
        }
      : {
          id: '6e9fc42b-8f70-4c39-9278-49d33043aac9',
          phone: '916388693472',
        };

    const mockProfile: ProfessionalProfile = isRajesh
      ? {
          id: 'a1000000-0000-0000-0000-000000000001',
          user_id: mockUser.id,
          full_name: 'Rajesh Kumar (Master AC Specialist)',
          phone: '+919876543210',
          rating: 5.0,
          total_jobs: 0,
          is_active: true,
          is_verified: true,
          metadata: {
            category: 'srv_ac_01',
            skills: ['srv_ac_01', 'srv_in_01', 'srv_ac_02', 'srv_el_01', 'srv_el_02', 'helping-hand', 'road-help'],
            base_location: {
              latitude: 30.352946,
              longitude: 77.938793,
              addressSnippet: 'Vikasnagar Main Market, Dehradun',
              city: 'Dehradun',
              pincode: '248007',
              serviceRadiusKm: 40,
            },
            vehicle: {
              type: 'TWO_WHEELER',
              vehicleNumber: 'UK07AB1234',
              drivingLicenseNumber: 'DL-UK-2022-9988',
            },
            experience_years: 5,
            city: 'Dehradun',
          },
        }
      : {
          id: 'b9a8d0d3-6a2f-449a-a1c0-8966467faf1a',
          user_id: mockUser.id,
          full_name: 'Kushi',
          phone: '916388693472',
          rating: 5.0,
          total_jobs: 0,
          is_active: true,
          is_verified: true,
          metadata: {
            category: 'srv_ac_01',
            skills: ['srv_ac_01', 'srv_in_01', 'srv_ac_02', 'srv_el_01', 'srv_el_02', 'helping-hand', 'road-help'],
            base_location: {
              latitude: 30.339250,
              longitude: 77.954200,
              addressSnippet: 'Vikasnagar, Dehradun',
              city: 'Dehradun',
              pincode: '248007',
              serviceRadiusKm: 40,
            },
            vehicle: {
              type: 'TWO_WHEELER',
              vehicleNumber: 'UP70FD3291',
              drivingLicenseNumber: 'DL-2982343421',
            },
            experience_years: 2,
            city: 'Dehradun',
          },
        };

    await AsyncStorage.setItem(
      '@serventica_demo_partner',
      JSON.stringify({ user: mockUser, profile: mockProfile })
    );

    setUser(mockUser);
    setProfile(mockProfile);
    setDutyStatus('OFFLINE');
    setAuthState('AUTHENTICATED');

    presenceService.initialize(mockProfile.id, 'OFFLINE');
    dispatchService.initialize(mockProfile.id);
    const result = await presenceService.setDutyStatus('AVAILABLE', mockProfile.id);
    setDutyStatus(result.status);
    await AsyncStorage.setItem(DUTY_STATUS_KEY, result.status);
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await loadPartnerProfile(user.id, user.phone);
    }
  };

  const updateProfile = async (updates: {
    fullName?: string;
    phone?: string;
    category?: string;
    skills?: string[];
    baseLocation?: BaseLocationInfo;
    serviceRadiusKm?: number;
  }) => {
    if (!profile?.id) {
      return { success: false, error: 'No partner profile active' };
    }
    const res = await onboardingService.updatePartnerProfile(profile.id, updates);
    if (res.success && res.profile) {
      setProfile(res.profile);
      // Update persistent session storage so edits are never lost
      try {
        await AsyncStorage.setItem(
          PARTNER_SESSION_KEY,
          JSON.stringify({ user, profile: res.profile })
        );
      } catch (e) {}

      // Also update local demo session storage if active
      try {
        const demoJson = await AsyncStorage.getItem('@serventica_demo_partner');
        if (demoJson) {
          const parsed = JSON.parse(demoJson);
          await AsyncStorage.setItem(
            '@serventica_demo_partner',
            JSON.stringify({ ...parsed, profile: res.profile })
          );
        }
      } catch (e) {}

      if (updates.baseLocation?.latitude && updates.baseLocation?.longitude) {
        presenceService.updateLocation(
          updates.baseLocation.latitude,
          updates.baseLocation.longitude
        );
      }
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  const logout = async () => {
    await presenceService.setDutyStatus('OFFLINE');
    presenceService.reset();
    dispatchService.destroy();
    await AsyncStorage.removeItem(PARTNER_SESSION_KEY);
    await AsyncStorage.removeItem('@serventica_demo_partner');
    await AsyncStorage.removeItem(DUTY_STATUS_KEY);
    await partnerAuthService.signOut();
    setUser(null);
    setProfile(null);
    setDutyStatus('OFFLINE');
    setAuthState('UNAUTHENTICATED');
  };

  return (
    <AuthContext.Provider
      value={{
        authState,
        user,
        profile,
        dutyStatus,
        isDutyLoading,
        sendOtp,
        verifyOtp,
        submitDeepOnboarding,
        toggleDuty,
        devDemoLogin,
        refreshProfile,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const usePartnerAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('usePartnerAuth must be used within an AuthProvider');
  }
  return context;
};
