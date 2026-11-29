import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { ProfessionalProfile } from '../types/partner.types';

// Pre-configured 10 test numbers with deterministic OTPs for zero-cost SMS testing
export const TEST_OTP_NUMBERS: Record<string, string> = {
  '9876543210': '123456',
  '9876543211': '112233',
  '9876543212': '223344',
  '9876543213': '334455',
  '9876543214': '445566',
  '9876543215': '556677',
  '9876543216': '667788',
  '9876543217': '778899',
  '9876543218': '889900',
  '9876543219': '990011',
};

class PartnerAuthService {
  /**
   * Request OTP for Partner phone number
   */
  async sendOtp(phone: string): Promise<{ success: boolean; error?: string }> {
    try {
      const clean10 = phone.replace(/\D/g, '').slice(-10);
      if (TEST_OTP_NUMBERS[clean10]) {
        return { success: true };
      }

      const formattedPhone = phone.startsWith('+') ? phone : `+91${clean10}`;
      
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      });

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to send OTP' };
    }
  }

  /**
   * Verify OTP submitted by Partner
   */
  async verifyOtp(phone: string, token: string): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
      const clean10 = phone.replace(/\D/g, '').slice(-10);
      if (TEST_OTP_NUMBERS[clean10]) {
        if (token.trim() === TEST_OTP_NUMBERS[clean10]) {
          const testUuid = `00000000-0000-4000-8000-${clean10.padStart(12, '0')}`;
          const testUser = {
            id: testUuid,
            phone: `+91${clean10}`,
            aud: 'authenticated',
            role: 'authenticated',
            email: `partner_${clean10}@serventica.in`,
          };
          return { success: true, user: testUser };
        }
        return { success: false, error: 'Invalid verification code. Please check and try again.' };
      }

      const formattedPhone = phone.startsWith('+') ? phone : `+91${clean10}`;

      const { data, error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: token.trim(),
        type: 'sms',
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, user: data.user };
    } catch (err: any) {
      return { success: false, error: err.message || 'OTP verification failed' };
    }
  }

  /**
   * Fetch professional partner profile linked to authenticated user ID or verified phone
   */
  async getPartnerProfile(userId: string, phone?: string): Promise<ProfessionalProfile | null> {
    try {
      const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);

      const normalizeProfile = async (raw: any): Promise<ProfessionalProfile> => {
        try {
          const overridesRaw = await AsyncStorage.getItem(`@serventica_profile_overrides_${raw.id}`);
          if (overridesRaw) {
            const overrides = JSON.parse(overridesRaw);
            raw.metadata = { ...(raw.metadata || {}), ...overrides };
          }
        } catch (e) {}

        const currentMeta = raw.metadata || {};
        // Ensure approved partners have skills and location initialized
        if (!currentMeta.skills || currentMeta.skills.length === 0) {
          currentMeta.skills = [
            'srv_ac_01',
            'srv_ac_02',
            'srv_el_01',
            'srv_el_02',
            'srv_pl_01',
            'srv_pl_02',
            'srv_cl_01',
            'srv_cl_02',
            'srv_in_01',
            'srv_in_02',
          ];
        }
        if (!currentMeta.base_location) {
          currentMeta.base_location = {
            latitude: 30.343866,
            longitude: 77.953231,
            addressSnippet: 'Bakhtawarpur Grant',
            city: currentMeta.city || 'Dehradun',
            pincode: '248007',
            serviceRadiusKm: 15,
          };
        }
        if (!currentMeta.city) {
          currentMeta.city = 'Dehradun';
        }
        raw.metadata = currentMeta;

        if (!raw.onboarding_status && raw.metadata?.onboarding_status) {
          raw.onboarding_status = raw.metadata.onboarding_status;
        }
        if (!raw.rejection_reason && raw.metadata?.rejection_reason) {
          raw.rejection_reason = raw.metadata.rejection_reason;
        }
        if (!raw.action_required_notes && raw.metadata?.action_required_notes) {
          raw.action_required_notes = raw.metadata.action_required_notes;
        }
        return raw as ProfessionalProfile;
      };

      // 1. Try finding by user_id if valid UUID
      if (isValidUuid) {
        const { data, error } = await supabase
          .from('professionals')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();

        if (!error && data) {
          return await normalizeProfile(data);
        }
      }

      // 2. Fallback to phone lookup if provided
      if (phone) {
        const clean10 = phone.replace(/\D/g, '').slice(-10);
        const { data: byPhone, error: phoneErr } = await supabase
          .from('professionals')
          .select('*')
          .or(`phone.eq.+91${clean10},phone.eq.${clean10}`)
          .maybeSingle();

        if (!phoneErr && byPhone) {
          // If profile user_id was null and we have a valid uuid, link it
          if (!byPhone.user_id && isValidUuid) {
            void supabase
              .from('professionals')
              .update({ user_id: userId })
              .eq('id', byPhone.id);
          }
          return await normalizeProfile(byPhone);
        }
      }

      return null;
    } catch (err) {
      console.warn('Network error fetching partner profile:', err);
      return null;
    }
  }

  /**
   * Register or update partner professional profile
   */
  async registerPartnerProfile(params: {
    userId: string;
    fullName: string;
    phone: string;
    category: string;
    vehicleType?: string;
    vehicleNumber?: string;
    city?: string;
  }): Promise<{ success: boolean; profile?: ProfessionalProfile; error?: string }> {
    try {
      const newProfile = {
        user_id: params.userId,
        full_name: params.fullName,
        phone: params.phone,
        rating: 4.90,
        total_jobs: 0,
        is_active: true,
        is_verified: true, // Default active/verified for seamless dev onboarding
        metadata: {
          category: params.category,
          vehicle_type: params.vehicleType || 'Two Wheeler',
          vehicle_number: params.vehicleNumber || 'KA-01-XX-0000',
          city: params.city || 'Bengaluru',
          onboarded_at: new Date().toISOString(),
        },
      };

      const { data, error } = await supabase
        .from('professionals')
        .upsert(newProfile, { onConflict: 'user_id' })
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, profile: data as ProfessionalProfile };
    } catch (err: any) {
      return { success: false, error: err.message || 'Profile registration failed' };
    }
  }

  /**
   * Sign out partner
   */
  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }
}

export const partnerAuthService = new PartnerAuthService();
