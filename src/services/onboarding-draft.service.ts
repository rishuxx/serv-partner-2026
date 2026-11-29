import AsyncStorage from '@react-native-async-storage/async-storage';
import { PartnerOnboardingDraft } from '../types/partner.types';

const DRAFT_STORAGE_KEY = '@serventica_partner_onboarding_draft';

export const INITIAL_ONBOARDING_DRAFT: PartnerOnboardingDraft = {
  currentStep: 1,
  phone: '',
  firstName: '',
  lastName: '',
  avatarUri: undefined,
  selectedServices: [],
  experienceLevel: '1–2 years',
  vehicleType: 'TWO_WHEELER',
  vehicleNumber: '',
  documents: {},
  workLocation: {
    city: 'Bengaluru',
    operatingZone: 'Central Zone',
    serviceRadiusKm: 15,
  },
  payoutDetails: {
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
  },
  status: 'DRAFT',
  updatedAt: new Date().toISOString(),
};

class OnboardingDraftService {
  /**
   * Retrieve active onboarding draft
   */
  async getDraft(): Promise<PartnerOnboardingDraft> {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...INITIAL_ONBOARDING_DRAFT, ...parsed };
      }
    } catch (e) {
      console.warn('Failed to load partner onboarding draft:', e);
    }
    return INITIAL_ONBOARDING_DRAFT;
  }

  /**
   * Persist partial or full updates to the draft
   */
  async saveDraft(updates: Partial<PartnerOnboardingDraft>): Promise<PartnerOnboardingDraft> {
    try {
      const current = await this.getDraft();
      const updated: PartnerOnboardingDraft = {
        ...current,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.warn('Failed to save partner onboarding draft:', e);
      return { ...INITIAL_ONBOARDING_DRAFT, ...updates };
    }
  }

  /**
   * Reset draft upon submission or account reset
   */
  async clearDraft(): Promise<void> {
    try {
      await AsyncStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear partner onboarding draft:', e);
    }
  }
}

export const onboardingDraftService = new OnboardingDraftService();
