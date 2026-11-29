import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { OnboardingStepLayout } from '../components/onboarding/OnboardingStepLayout';
import { Step1PersonalInfo } from '../components/onboarding/steps/Step1PersonalInfo';
import { Step2ProfilePhoto } from '../components/onboarding/steps/Step2ProfilePhoto';
import { Step3Services } from '../components/onboarding/steps/Step3Services';
import { Step4Experience } from '../components/onboarding/steps/Step4Experience';
import { Step5Vehicle } from '../components/onboarding/steps/Step5Vehicle';
import { Step6IdentityDocs } from '../components/onboarding/steps/Step6IdentityDocs';
import { Step7WorkLocation } from '../components/onboarding/steps/Step7WorkLocation';
import { Step8PaymentDetails } from '../components/onboarding/steps/Step8PaymentDetails';
import { Step9ReviewApplication } from '../components/onboarding/steps/Step9ReviewApplication';
import {
  onboardingDraftService,
  INITIAL_ONBOARDING_DRAFT,
} from '../services/onboarding-draft.service';
import {
  onboardingService,
  PlatformService,
  FALLBACK_PLATFORM_SERVICES,
} from '../services/onboarding.service';
import { usePartnerAuth } from '../context/AuthContext';
import { PartnerOnboardingDraft } from '../types/partner.types';

interface PartnerOnboardingScreenProps {
  onExit?: () => void;
  onSubmitSuccess?: () => void;
}

export const PartnerOnboardingScreen: React.FC<PartnerOnboardingScreenProps> = ({
  onExit,
  onSubmitSuccess,
}) => {
  const { user, refreshProfile } = usePartnerAuth();
  const [draft, setDraft] = useState<PartnerOnboardingDraft>(INITIAL_ONBOARDING_DRAFT);
  const [step, setStep] = useState<number>(1);
  const [availableServices, setAvailableServices] = useState<PlatformService[]>(FALLBACK_PLATFORM_SERVICES);
  const [loadingServices, setLoadingServices] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Field validation errors
  const [firstNameError, setFirstNameError] = useState<string | null>(null);
  const [lastNameError, setLastNameError] = useState<string | null>(null);
  const [accountMatchError, setAccountMatchError] = useState<string | null>(null);
  const [ifscError, setIfscError] = useState<string | null>(null);
  const [agreedToDeclaration, setAgreedToDeclaration] = useState(true);

  // Helper state for confirm bank account number
  const [confirmAccountNumber, setConfirmAccountNumber] = useState('');

  // 1. Restore saved draft on mount
  useEffect(() => {
    let mounted = true;
    onboardingDraftService.getDraft().then((saved) => {
      if (mounted && saved) {
        setDraft(saved);
        if (saved.payoutDetails?.accountNumber) {
          setConfirmAccountNumber(saved.payoutDetails.accountNumber);
        }
        if (saved.currentStep && saved.currentStep >= 1 && saved.currentStep <= 9) {
          setStep(saved.currentStep);
        }
      }
    });

    setLoadingServices(true);
    onboardingService.getAvailablePlatformServices().then((services) => {
      if (mounted) {
        setAvailableServices(services);
        setLoadingServices(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  // Auto-save updates to draft
  const updateDraft = (updates: Partial<PartnerOnboardingDraft>) => {
    setErrorMessage(null);
    setDraft((prev) => {
      const next = { ...prev, ...updates };
      void onboardingDraftService.saveDraft(next);
      return next;
    });
  };

  // Back navigation
  const handleBack = () => {
    setErrorMessage(null);
    if (step > 1) {
      const prevStep = step - 1;
      setStep(prevStep);
      updateDraft({ currentStep: prevStep });
    } else {
      onExit?.();
    }
  };

  // Direct jump from Review screen
  const handleJumpToStep = (stepNumber: number) => {
    setErrorMessage(null);
    setStep(stepNumber);
    updateDraft({ currentStep: stepNumber });
  };

  // Handle final application submission
  const handleSubmitApplication = async () => {
    if (!agreedToDeclaration) {
      setErrorMessage('Please accept the partner declaration to submit your application.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const userId = user?.id || `usr_temp_${Date.now()}`;
      const phone = user?.phone || draft.phone || '9876543210';

      // 1. Submit through onboardingService
      const res = await onboardingService.submitDeepOnboarding({
        userId,
        phone,
        fullName: `${draft.firstName.trim()} ${draft.lastName.trim()}`,
        skills: draft.selectedServices,
        baseLocation: {
          latitude: draft.workLocation.latitude || 12.9716,
          longitude: draft.workLocation.longitude || 77.5946,
          addressSnippet: `${draft.workLocation.operatingZone}, ${draft.workLocation.city}`,
          city: draft.workLocation.city,
          serviceRadiusKm: draft.workLocation.serviceRadiusKm,
        },
        vehicle: {
          type: draft.vehicleType,
          vehicleNumber: draft.vehicleNumber,
          drivingLicenseNumber: draft.documents?.drivingLicenseNumber,
        },
        experienceYears: draft.experienceLevel.includes('5') ? 5 : draft.experienceLevel.includes('3') ? 3 : 2,
      });

      // 2. Mark draft status as SUBMITTED
      await updateDraft({ status: 'SUBMITTED', currentStep: 10 });
      await refreshProfile();

      setIsSubmitting(false);
      if (onSubmitSuccess) {
        onSubmitSuccess();
      } else {
        setStep(10);
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Failed to submit application. Please verify network and try again.');
    }
  };

  // Continue handler per step
  const handleContinue = () => {
    setErrorMessage(null);

    // --- STEP 1: Personal Details ---
    if (step === 1) {
      let hasError = false;
      const fName = draft.firstName.trim();
      const lName = draft.lastName.trim();

      if (fName.length < 2) {
        setFirstNameError('First name must be at least 2 characters');
        hasError = true;
      } else {
        setFirstNameError(null);
      }

      if (lName.length < 1) {
        setLastNameError('Please enter your last name');
        hasError = true;
      } else {
        setLastNameError(null);
      }

      if (hasError) return;

      updateDraft({ currentStep: 2, firstName: fName, lastName: lName });
      setStep(2);
      return;
    }

    // --- STEP 2: Profile Photo ---
    if (step === 2) {
      updateDraft({ currentStep: 3 });
      setStep(3);
      return;
    }

    // --- STEP 3: Choose Services ---
    if (step === 3) {
      if (!draft.selectedServices || draft.selectedServices.length === 0) {
        setErrorMessage('Please select at least one service category.');
        return;
      }
      updateDraft({ currentStep: 4 });
      setStep(4);
      return;
    }

    // --- STEP 4: Experience ---
    if (step === 4) {
      if (!draft.experienceLevel) {
        setErrorMessage('Please select your experience level.');
        return;
      }
      updateDraft({ currentStep: 5 });
      setStep(5);
      return;
    }

    // --- STEP 5: Vehicle Details ---
    if (step === 5) {
      if (!draft.vehicleType) {
        setErrorMessage('Please select how you travel for work.');
        return;
      }
      updateDraft({ currentStep: 6 });
      setStep(6);
      return;
    }

    // --- STEP 6: Identity Documents ---
    if (step === 6) {
      const aadhaar = draft.documents?.aadhaarNumber?.replace(/\D/g, '') || '';
      if (aadhaar.length > 0 && aadhaar.length !== 12) {
        setErrorMessage('Aadhaar number must be exactly 12 digits.');
        return;
      }

      const isMotorVehicle = draft.vehicleType === 'TWO_WHEELER' || draft.vehicleType === 'CAR';
      if (isMotorVehicle && !draft.documents?.drivingLicenseNumber && !draft.documents?.drivingLicenseUri) {
        // Optional reminder or enforce
      }

      updateDraft({ currentStep: 7 });
      setStep(7);
      return;
    }

    // --- STEP 7: Work Location ---
    if (step === 7) {
      if (!draft.workLocation.city || !draft.workLocation.operatingZone) {
        setErrorMessage('Please select your operating city and zone.');
        return;
      }
      updateDraft({ currentStep: 8 });
      setStep(8);
      return;
    }

    // --- STEP 8: Payment Details ---
    if (step === 8) {
      const acc = draft.payoutDetails.accountNumber.trim();
      const ifsc = draft.payoutDetails.ifscCode.trim();

      if (acc.length > 0) {
        if (acc !== confirmAccountNumber.trim()) {
          setAccountMatchError('Account numbers do not match');
          return;
        } else {
          setAccountMatchError(null);
        }
      }

      if (ifsc.length > 0 && ifsc.length !== 11) {
        setIfscError('IFSC code must be 11 characters (e.g. HDFC0000123)');
        return;
      } else {
        setIfscError(null);
      }

      updateDraft({ currentStep: 9 });
      setStep(9);
      return;
    }

    // --- STEP 9: Final Review & Submit ---
    if (step === 9) {
      void handleSubmitApplication();
      return;
    }
  };

  // Toggle service selection in Step 3
  const handleToggleService = (serviceId: string) => {
    const current = draft.selectedServices || [];
    const next = current.includes(serviceId)
      ? current.filter((id) => id !== serviceId)
      : [...current, serviceId];
    updateDraft({ selectedServices: next });
  };

  // Step Meta Configuration
  const getStepConfig = () => {
    switch (step) {
      case 1:
        return {
          title: "What's Your Name?",
          subtitle: 'Enter your legal name as it appears on your official documents.',
          content: (
            <Step1PersonalInfo
              firstName={draft.firstName}
              lastName={draft.lastName}
              onChangeFirstName={(val) => {
                setFirstNameError(null);
                updateDraft({ firstName: val });
              }}
              onChangeLastName={(val) => {
                setLastNameError(null);
                updateDraft({ lastName: val });
              }}
              firstNameError={firstNameError}
              lastNameError={lastNameError}
            />
          ),
        };
      case 2:
        return {
          title: 'Add Your Photo',
          subtitle: 'Upload a clear, recent photo of your face for customer recognition.',
          content: (
            <Step2ProfilePhoto
              avatarUri={draft.avatarUri}
              onAvatarSelected={(uri) => updateDraft({ avatarUri: uri })}
            />
          ),
        };
      case 3:
        return {
          title: 'What Services Do You Provide?',
          subtitle: 'Select all service categories you are qualified to perform.',
          content: (
            <Step3Services
              services={availableServices}
              selectedServiceIds={draft.selectedServices || []}
              onToggleService={handleToggleService}
              isLoading={loadingServices}
            />
          ),
        };
      case 4:
        return {
          title: 'Your Work Experience',
          subtitle: 'How many years have you worked in your selected services?',
          content: (
            <Step4Experience
              selectedLevel={draft.experienceLevel}
              onSelectLevel={(level) => updateDraft({ experienceLevel: level })}
            />
          ),
        };
      case 5:
        return {
          title: 'How Do You Travel for Work?',
          subtitle: 'Choose the transport you use for arriving at customer locations.',
          content: (
            <Step5Vehicle
              selectedVehicleType={draft.vehicleType}
              vehicleNumber={draft.vehicleNumber || ''}
              onSelectVehicleType={(type) => updateDraft({ vehicleType: type })}
              onChangeVehicleNumber={(val) => updateDraft({ vehicleNumber: val })}
            />
          ),
        };
      case 6:
        return {
          title: 'Verify Your Identity',
          subtitle: 'Upload government-issued identity documents for verification.',
          content: (
            <Step6IdentityDocs
              vehicleType={draft.vehicleType}
              aadhaarNumber={draft.documents?.aadhaarNumber}
              aadhaarUri={draft.documents?.aadhaarUri}
              panNumber={draft.documents?.panNumber}
              panUri={draft.documents?.panUri}
              drivingLicenseNumber={draft.documents?.drivingLicenseNumber}
              drivingLicenseUri={draft.documents?.drivingLicenseUri}
              onChangeAadhaarNumber={(val) =>
                updateDraft({ documents: { ...draft.documents, aadhaarNumber: val } })
              }
              onAadhaarUploaded={(uri) =>
                updateDraft({ documents: { ...draft.documents, aadhaarUri: uri } })
              }
              onChangePanNumber={(val) =>
                updateDraft({ documents: { ...draft.documents, panNumber: val } })
              }
              onPanUploaded={(uri) =>
                updateDraft({ documents: { ...draft.documents, panUri: uri } })
              }
              onChangeDrivingLicenseNumber={(val) =>
                updateDraft({ documents: { ...draft.documents, drivingLicenseNumber: val } })
              }
              onDrivingLicenseUploaded={(uri) =>
                updateDraft({ documents: { ...draft.documents, drivingLicenseUri: uri } })
              }
            />
          ),
        };
      case 7:
        return {
          title: 'Where Will You Work?',
          subtitle: 'Select your operating city and primary dispatch zones.',
          content: (
            <Step7WorkLocation
              selectedCity={draft.workLocation.city}
              selectedZone={draft.workLocation.operatingZone}
              serviceRadiusKm={draft.workLocation.serviceRadiusKm}
              onSelectCity={(city) =>
                updateDraft({ workLocation: { ...draft.workLocation, city } })
              }
              onSelectZone={(operatingZone) =>
                updateDraft({ workLocation: { ...draft.workLocation, operatingZone } })
              }
              onSelectRadius={(serviceRadiusKm) =>
                updateDraft({ workLocation: { ...draft.workLocation, serviceRadiusKm } })
              }
              onDetectLocation={(latitude, longitude) =>
                updateDraft({ workLocation: { ...draft.workLocation, latitude, longitude } })
              }
            />
          ),
        };
      case 8:
        return {
          title: 'Add Your Bank Details',
          subtitle: 'Weekly earnings will be directly transferred via automated IMPS.',
          content: (
            <Step8PaymentDetails
              accountHolderName={draft.payoutDetails.accountHolderName}
              accountNumber={draft.payoutDetails.accountNumber}
              confirmAccountNumber={confirmAccountNumber}
              ifscCode={draft.payoutDetails.ifscCode}
              onChangeHolderName={(accountHolderName) =>
                updateDraft({ payoutDetails: { ...draft.payoutDetails, accountHolderName } })
              }
              onChangeAccountNumber={(accountNumber) =>
                updateDraft({ payoutDetails: { ...draft.payoutDetails, accountNumber } })
              }
              onChangeConfirmNumber={(val) => {
                setAccountMatchError(null);
                setConfirmAccountNumber(val);
              }}
              onChangeIfscCode={(ifscCode) => {
                setIfscError(null);
                updateDraft({ payoutDetails: { ...draft.payoutDetails, ifscCode } })
              }}
              accountMatchError={accountMatchError}
              ifscError={ifscError}
            />
          ),
        };
      case 9:
        return {
          title: 'Review Your Details',
          subtitle: 'Confirm your application information before final submission.',
          content: (
            <Step9ReviewApplication
              draft={draft}
              allServices={availableServices}
              agreedToDeclaration={agreedToDeclaration}
              onToggleDeclaration={() => setAgreedToDeclaration(!agreedToDeclaration)}
              onJumpToStep={handleJumpToStep}
            />
          ),
        };
      default:
        return {
          title: 'Application Submitted',
          subtitle: "We're reviewing your application.",
          content: (
            <View style={styles.submittedCard}>
              <Text style={styles.submittedEmoji}>⏳</Text>
              <Text style={styles.submittedHeading}>Under Verification</Text>
              <Text style={styles.submittedText}>
                Your application has been received and is currently under review by our operations team.
              </Text>
            </View>
          ),
        };
    }
  };

  const currentConfig = getStepConfig();

  return (
    <OnboardingStepLayout
      step={step}
      totalSteps={10}
      title={currentConfig.title}
      subtitle={currentConfig.subtitle}
      onBack={handleBack}
      onContinue={handleContinue}
      continueText={step === 9 ? 'SUBMIT APPLICATION' : 'CONTINUE'}
      isLoading={isSubmitting}
      errorMessage={errorMessage}
    >
      {currentConfig.content}
    </OnboardingStepLayout>
  );
};

const styles = StyleSheet.create({
  submittedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 24,
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
  },
  submittedEmoji: {
    fontSize: 52,
    marginBottom: 6,
  },
  submittedHeading: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 22,
    color: '#0F172A',
  },
  submittedText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },
});
