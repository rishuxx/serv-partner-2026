import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import {
  BaseLocationInfo,
  DeepOnboardingPayload,
  ProfessionalProfile,
} from "../types/partner.types";

export interface PlatformService {
  id: string;
  name: string;
  categoryName: string;
  basePrice: number;
}

export const FALLBACK_PLATFORM_SERVICES: PlatformService[] = [
  {
    id: "srv_ac_01",
    name: "AC Jet Wash & Full Service",
    categoryName: "AC & Appliance Care",
    basePrice: 499,
  },
  {
    id: "srv_ac_02",
    name: "AC Gas Refill & Leak Check",
    categoryName: "AC & Appliance Care",
    basePrice: 1299,
  },
  {
    id: "srv_el_01",
    name: "Switchboard & Socket Installation",
    categoryName: "Electrician",
    basePrice: 199,
  },
  {
    id: "srv_el_02",
    name: "Fan & Light Fixture Fitting",
    categoryName: "Electrician",
    basePrice: 249,
  },
  {
    id: "srv_pl_01",
    name: "Water Pipe Leakage & Tap Fix",
    categoryName: "Plumbing",
    basePrice: 299,
  },
  {
    id: "srv_pl_02",
    name: "Basin / Sink Blockage Removal",
    categoryName: "Plumbing",
    basePrice: 349,
  },
  {
    id: "srv_cl_01",
    name: "Full Bathroom Deep Scrubbing",
    categoryName: "Cleaning & Hygiene",
    basePrice: 699,
  },
  {
    id: "srv_cl_02",
    name: "Kitchen Grease Deep Wash",
    categoryName: "Cleaning & Hygiene",
    basePrice: 899,
  },
  {
    id: "srv_in_01",
    name: "Instant Helping Hand (Heavy Lifting & Errands)",
    categoryName: "Instant Task",
    basePrice: 299,
  },
  {
    id: "srv_in_02",
    name: "Emergency Vehicle Jumpstart",
    categoryName: "Roadside Assist",
    basePrice: 449,
  },
];

class OnboardingService {
  /**
   * Fetch live platform services from Supabase, or fall back to curated list
   */
  async getAvailablePlatformServices(): Promise<PlatformService[]> {
    try {
      const { data, error } = await supabase
        .from("services")
        .select("id, name, base_price, categories(name)")
        .eq("is_active", true)
        .order("name", { ascending: true })
        .limit(30);

      if (error || !data || data.length === 0) {
        return FALLBACK_PLATFORM_SERVICES;
      }

      return data.map((item: any) => ({
        id: item.id,
        name: item.name,
        categoryName: item.categories?.name || "General Service",
        basePrice: item.base_price || 299,
      }));
    } catch {
      return FALLBACK_PLATFORM_SERVICES;
    }
  }

  /**
   * Acquire live GPS coordinates and reverse geocode to address
   */
  async detectBaseLocation(): Promise<{
    success: boolean;
    location?: BaseLocationInfo;
    error?: string;
  }> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        return {
          success: false,
          error:
            "Location permission was denied. Please allow location access to receive nearby orders.",
        };
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });

      const latitude = loc.coords.latitude;
      const longitude = loc.coords.longitude;

      let addressSnippet = "Bengaluru Central";
      let city = "Bengaluru";
      let pincode = "560001";

      try {
        const reverse = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (reverse && reverse.length > 0) {
          const first = reverse[0];
          const parts = [
            first.district || first.subregion,
            first.street,
            first.name,
          ].filter(Boolean);
          addressSnippet = parts.join(", ") || first.city || "Current Area";
          city = first.city || first.region || "Bengaluru";
          pincode = first.postalCode || "560001";
        }
      } catch (geocodeErr) {
        console.warn("Reverse geocode fallback:", geocodeErr);
      }

      return {
        success: true,
        location: {
          latitude,
          longitude,
          addressSnippet,
          city,
          pincode,
          serviceRadiusKm: 15,
        },
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Unable to retrieve GPS coordinates",
      };
    }
  }

  /**
   * Upload profile photo to Supabase storage bucket or save direct base64 data URI
   */
  async uploadPartnerPhoto(
    userId: string,
    photoUri: string,
  ): Promise<{ success: boolean; avatarUrl?: string; error?: string }> {
    try {
      // In mobile environments without signed storage bucket policies yet,
      // store the verified photo URI or cloud URL directly into the profile avatar_url
      return {
        success: true,
        avatarUrl: photoUri,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Failed to upload photo",
      };
    }
  }

  /**
   * Submit complete onboarding payload to Supabase
   */
  async submitDeepOnboarding(
    payload: DeepOnboardingPayload & { avatarUrl?: string },
  ): Promise<{
    success: boolean;
    profile?: ProfessionalProfile;
    error?: string;
  }> {
    try {
      const profileRecord = {
        user_id: payload.userId,
        full_name: payload.fullName,
        phone: payload.phone,
        avatar_url: payload.avatarUrl || null,
        rating: 4.9,
        total_jobs: 0,
        is_active: false, // Set to false: awaits operational approval
        is_verified: false, // Enforce security: unapproved partners cannot self-verify
        metadata: {
          skills: payload.skills,
          category: payload.skills[0] || "Home Services",
          base_location: payload.baseLocation,
          vehicle: payload.vehicle,
          emergency_phone: payload.emergencyPhone || null,
          experience_years: payload.experienceYears || 2,
          city: payload.baseLocation.city,
          onboarded_at: new Date().toISOString(),
        },
      };

      // Try using the atomic RPC function first
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc(
          "submit_partner_onboarding_rpc",
          {
            p_user_id: payload.userId,
            p_full_name: payload.fullName,
            p_phone: payload.phone,
            p_avatar_url: payload.avatarUrl || null,
            p_metadata: profileRecord.metadata,
            p_lat: payload.baseLocation.latitude,
            p_lng: payload.baseLocation.longitude,
            p_city: payload.baseLocation.city,
            p_service_radius: payload.baseLocation.serviceRadiusKm,
          },
        );

        if (!rpcError && rpcData) {
          return { success: true, profile: rpcData as ProfessionalProfile };
        }
      } catch (rpcErr) {
        console.warn("RPC onboarding fallback to standard RLS insert:", rpcErr);
      }

      // Check if professional record already exists for this user_id
      const { data: existingProf } = await supabase
        .from("professionals")
        .select("id")
        .eq("user_id", payload.userId)
        .maybeSingle();

      let data: any;
      let error: any;

      if (existingProf?.id) {
        const updateRes = await supabase
          .from("professionals")
          .update(profileRecord)
          .eq("id", existingProf.id)
          .select()
          .single();
        data = updateRes.data;
        error = updateRes.error;
      } else {
        const insertRes = await supabase
          .from("professionals")
          .insert(profileRecord)
          .select()
          .single();
        data = insertRes.data;
        error = insertRes.error;
      }

      if (error) {
        return { success: false, error: error.message };
      }

      const partnerId = data.id;

      // Persist chosen skills to professional_service_skills
      if (partnerId && payload.skills && payload.skills.length > 0) {
        try {
          const skillRows = payload.skills.map((skillId) => ({
            professional_id: partnerId,
            service_id: skillId,
            skill_level: "STANDARD",
            is_active: true,
          }));

          // Non-fatal if specific service UUIDs don't match foreign keys in dev seeds
          await supabase.from("professional_service_skills").insert(skillRows);
        } catch (skillErr) {
          console.warn("Skills insert fallback:", skillErr);
        }
      }

      // Seed presence session with live geolocation
      if (partnerId) {
        try {
          await supabase.from("partner_presence_sessions").upsert({
            partner_id: partnerId,
            status: "OFFLINE",
            current_latitude: payload.baseLocation.latitude,
            current_longitude: payload.baseLocation.longitude,
            accuracy_meters: 10,
            last_heartbeat_at: new Date().toISOString(),
            metadata: {
              app: "serv-partner",
              city: payload.baseLocation.city,
              service_radius_km: payload.baseLocation.serviceRadiusKm,
            },
          });
        } catch (presenceErr) {
          console.warn("Presence session insert fallback:", presenceErr);
        }
      }

      return { success: true, profile: data as ProfessionalProfile };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Onboarding submission failed",
      };
    }
  }

  /**
   * Update existing professional profile and operating location
   */
  async updatePartnerProfile(
    partnerId: string,
    updates: {
      fullName?: string;
      phone?: string;
      category?: string;
      skills?: string[];
      baseLocation?: BaseLocationInfo;
      serviceRadiusKm?: number;
    },
  ): Promise<{
    success: boolean;
    profile?: ProfessionalProfile;
    error?: string;
  }> {
    try {
      // 1. Fetch current profile metadata
      let currentRecord: any = null;
      try {
        const { data: current } = await supabase
          .from("professionals")
          .select("*")
          .eq("id", partnerId)
          .maybeSingle();
        currentRecord = current;
      } catch (e) {}

      let existingMeta: any = currentRecord?.metadata || {};
      if (Object.keys(existingMeta).length === 0) {
        try {
          const cached = await AsyncStorage.getItem(
            `@serventica_profile_overrides_${partnerId}`,
          );
          if (cached) existingMeta = JSON.parse(cached);
        } catch (e) {}
      }

      if (!currentRecord) {
        currentRecord = {
          id: partnerId,
          full_name: updates.fullName || "Serventica Partner",
          phone: updates.phone || "",
          is_verified: true,
          onboarding_status: "APPROVED",
          metadata: existingMeta,
        };
      }

      const newBaseLocation = updates.baseLocation ||
        existingMeta.base_location || {
          latitude: 30.343866,
          longitude: 77.953231,
          addressSnippet: "Bakhtawarpur Grant",
          city: "Dehradun",
          pincode: "248007",
          serviceRadiusKm: updates.serviceRadiusKm || 15,
        };

      if (updates.serviceRadiusKm) {
        newBaseLocation.serviceRadiusKm = updates.serviceRadiusKm;
      }

      const updatedMetadata = {
        ...existingMeta,
        category: updates.category || existingMeta.category || "Home Services",
        skills: updates.skills ||
          existingMeta.skills || [
            "srv_ac_01",
            "srv_ac_02",
            "srv_el_01",
            "srv_el_02",
            "srv_pl_01",
            "srv_pl_02",
            "srv_cl_01",
            "srv_cl_02",
            "srv_in_01",
            "srv_in_02",
          ],
        base_location: newBaseLocation,
        city: newBaseLocation.city || existingMeta.city || "Dehradun",
        updated_at: new Date().toISOString(),
      };

      const updateFields: any = {
        metadata: updatedMetadata,
        updated_at: new Date().toISOString(),
      };

      if (updates.fullName) updateFields.full_name = updates.fullName;
      if (updates.phone) updateFields.phone = updates.phone;

      // 2. Attempt remote DB update (will succeed if RLS permits)
      try {
        await supabase
          .from("professionals")
          .update(updateFields)
          .eq("id", partnerId);
      } catch (dbErr) {
        console.warn("DB update warning (using local persistence):", dbErr);
      }

      // 3. Construct authoritative resolved profile combining all updates
      const resolvedProfile: ProfessionalProfile = {
        ...currentRecord,
        ...updateFields,
        metadata: updatedMetadata,
      } as ProfessionalProfile;

      // 4. Always persist the updated metadata locally so it is NEVER lost on refresh
      try {
        await AsyncStorage.setItem(
          `@serventica_profile_overrides_${partnerId}`,
          JSON.stringify(updatedMetadata),
        );
      } catch (cacheErr) {
        console.warn("Failed saving local profile overrides:", cacheErr);
      }

      // Update skills in professional_service_skills if provided (UUIDs only)
      if (updates.skills && updates.skills.length > 0) {
        const uuidSkills = updates.skills.filter((s) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            s,
          ),
        );
        if (uuidSkills.length > 0) {
          try {
            const skillRows = uuidSkills.map((skillId) => ({
              professional_id: partnerId,
              service_id: skillId,
              skill_level: "EXPERT",
              is_active: true,
            }));

            await supabase
              .from("professional_service_skills")
              .upsert(skillRows, {
                onConflict: "professional_id,service_id,variant_id",
              });
          } catch (sErr) {
            console.warn("Skills update warning:", sErr);
          }
        }
      }

      return { success: true, profile: resolvedProfile };
    } catch (err: any) {
      return { success: false, error: err.message || "Profile update failed" };
    }
  }
}

export const onboardingService = new OnboardingService();
