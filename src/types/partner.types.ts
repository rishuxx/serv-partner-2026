export type PartnerDutyStatus = 'OFFLINE' | 'AVAILABLE' | 'BUSY' | 'PAUSED';

export type PartnerVerificationStatus = 'UNREGISTERED' | 'PENDING_APPROVAL' | 'VERIFIED' | 'SUSPENDED';

export type PartnerOnboardingStatus =
  | 'NOT_STARTED'
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ACTION_REQUIRED'
  | 'TRAINING_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

export interface BaseLocationInfo {
  latitude: number;
  longitude: number;
  addressSnippet: string;
  city: string;
  pincode?: string;
  serviceRadiusKm: number;
}

export interface VehicleInfo {
  type: string;
  vehicleNumber?: string;
  drivingLicenseNumber?: string;
}

export interface BankPayoutDetails {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName?: string;
  isVerified?: boolean;
}

export interface PartnerDocumentRecord {
  type: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE' | 'CERTIFICATION';
  documentNumber?: string;
  fileUri?: string;
  isUploaded: boolean;
  status?: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface PartnerOnboardingDraft {
  currentStep: number;
  phone: string;
  firstName: string;
  lastName: string;
  avatarUri?: string;
  selectedServices: string[];
  experienceLevel: string;
  vehicleType: string;
  vehicleNumber?: string;
  documents: {
    aadhaarNumber?: string;
    aadhaarUri?: string;
    panNumber?: string;
    panUri?: string;
    drivingLicenseNumber?: string;
    drivingLicenseUri?: string;
  };
  workLocation: {
    city: string;
    operatingZone: string;
    latitude?: number;
    longitude?: number;
    serviceRadiusKm: number;
  };
  payoutDetails: BankPayoutDetails;
  status: PartnerOnboardingStatus;
  updatedAt: string;
}

export interface SkillCategory {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  isInstantWaveEligible: boolean;
}

export interface DeepOnboardingPayload {
  userId: string;
  fullName: string;
  phone: string;
  emergencyPhone?: string;
  skills: string[];
  baseLocation: BaseLocationInfo;
  vehicle: VehicleInfo;
  experienceYears?: number;
}

export interface ProfessionalProfile {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  avatar_url?: string;
  rating: number;
  total_jobs: number;
  is_active: boolean;
  is_verified: boolean;
  onboarding_status?: PartnerOnboardingStatus;
  onboarding_step?: number;
  rejection_reason?: string;
  action_required_notes?: string;
  metadata?: {
    category?: string;
    skills?: string[];
    base_location?: BaseLocationInfo;
    vehicle?: VehicleInfo;
    emergency_phone?: string;
    experience_years?: number;
    city?: string;
    onboarded_at?: string;
  };
  created_at?: string;
}

export interface PresenceSession {
  id: string;
  partner_id: string;
  status: PartnerDutyStatus;
  current_latitude?: number | null;
  current_longitude?: number | null;
  accuracy_meters?: number | null;
  last_heartbeat_at: string;
}

export interface DispatchOffer {
  id: string;
  dispatch_request_id: string;
  booking_id: string;
  partner_id: string;
  status: 'OFFERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  offered_at: string;
  expires_at: string;
  estimated_payout: number;
  service_name: string;
  customer_name: string;
  distance_km: number;
  address_snippet: string;
}
