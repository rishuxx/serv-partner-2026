import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import {
  X,
  MapPin,
  Compass,
  Navigation,
  User,
  Phone,
  Briefcase,
  Check,
  CheckCircle2,
  Sliders,
  Layers,
} from "lucide-react-native";
import * as Location from "expo-location";

import { ServenticaTokens } from "../../theme/colors";
import { usePartnerAuth } from "../../context/AuthContext";
import {
  onboardingService,
  PlatformService,
} from "../../services/onboarding.service";
import { presenceService } from "../../services/presence.service";

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  onClose,
}) => {
  const { profile, updateProfile, refreshProfile } = usePartnerAuth();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [category, setCategory] = useState(
    profile?.metadata?.category || "Home Services",
  );

  // Location & Coverage
  const [addressSnippet, setAddressSnippet] = useState(
    profile?.metadata?.base_location?.addressSnippet || "",
  );
  const [city, setCity] = useState(profile?.metadata?.city || "");
  const [latitude, setLatitude] = useState(
    profile?.metadata?.base_location?.latitude != null
      ? String(profile.metadata.base_location.latitude)
      : "",
  );
  const [longitude, setLongitude] = useState(
    profile?.metadata?.base_location?.longitude != null
      ? String(profile.metadata.base_location.longitude)
      : "",
  );
  const [radiusKm, setRadiusKm] = useState(
    profile?.metadata?.base_location?.serviceRadiusKm || 15,
  );

  // Available skills & selection
  const [allServices, setAllServices] = useState<PlatformService[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    profile?.metadata?.skills || [],
  );
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadServices = useCallback(async () => {
    setIsLoadingServices(true);
    const services = await onboardingService.getAvailablePlatformServices();
    setAllServices(services);
    setIsLoadingServices(false);
  }, []);

  useEffect(() => {
    if (visible) {
      if (profile) {
        setFullName(profile.full_name || "");
        setPhone(profile.phone || "");
        setCategory(profile.metadata?.category || "Home Services");
        setAddressSnippet(
          profile.metadata?.base_location?.addressSnippet || "",
        );
        setCity(profile.metadata?.city || "");
        setLatitude(
          profile.metadata?.base_location?.latitude != null
            ? String(profile.metadata.base_location.latitude)
            : "",
        );
        setLongitude(
          profile.metadata?.base_location?.longitude != null
            ? String(profile.metadata.base_location.longitude)
            : "",
        );
        setRadiusKm(profile.metadata?.base_location?.serviceRadiusKm || 15);
        const currentSkills = profile.metadata?.skills;
        setSelectedSkills(
          currentSkills && currentSkills.length > 0
            ? currentSkills
            : [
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
        );
      }
      loadServices();
    }
  }, [visible, profile, loadServices]);

  const handleUseCurrentGps = async () => {
    setIsDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Please allow location permission in phone settings.",
        );
        setIsDetectingGps(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;
      setLatitude(String(lat));
      setLongitude(String(lng));

      // Update live presence tracker right away
      const locationSynced = await presenceService.updateLocation(
        lat,
        lng,
        loc.coords.accuracy ?? 10,
      );
      if (!locationSynced) {
        throw new Error(
          "GPS was detected, but the live location could not be saved. Check your connection and try again.",
        );
      }

      try {
        const rev = await Location.reverseGeocodeAsync({
          latitude: lat,
          longitude: lng,
        });
        if (rev && rev[0]) {
          const first = rev[0];
          const snippet = [
            first.district || first.subregion,
            first.street,
            first.name,
          ]
            .filter(Boolean)
            .join(", ");
          if (snippet) setAddressSnippet(snippet);
          if (first.city) setCity(first.city);
        }
      } catch (e) {}

      Alert.alert(
        "GPS Synced",
        `Set location to ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      );
    } catch (err: any) {
      Alert.alert(
        "Location Error",
        err?.message || "Could not fetch current GPS",
      );
    } finally {
      setIsDetectingGps(false);
    }
  };

  const toggleSkill = (serviceId: string) => {
    setSelectedSkills((prev) => {
      if (prev.includes(serviceId)) {
        return prev.filter((id) => id !== serviceId);
      } else {
        return [...prev, serviceId];
      }
    });
  };

  const handleSelectAllSkills = () => {
    if (selectedSkills.length === allServices.length) {
      setSelectedSkills([]);
    } else {
      setSelectedSkills(allServices.map((s) => s.id));
    }
  };

  const handleSave = async () => {
    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);

    if (isNaN(latNum) || isNaN(lngNum)) {
      Alert.alert(
        "Invalid Coordinates",
        "Please enter valid numbers for latitude and longitude.",
      );
      return;
    }

    setIsSaving(true);
    const res = await updateProfile({
      fullName: fullName.trim() || profile?.full_name,
      phone: phone.trim() || profile?.phone,
      category,
      skills: selectedSkills,
      serviceRadiusKm: radiusKm,
      baseLocation: {
        latitude: latNum,
        longitude: lngNum,
        addressSnippet,
        city,
        pincode: profile?.metadata?.base_location?.pincode || "248007",
        serviceRadiusKm: radiusKm,
      },
    });

    setIsSaving(false);

    if (res.success) {
      // Sync heartbeat with new coordinates
      await refreshProfile();
      Alert.alert(
        "Profile Updated",
        "Location and skills have been successfully synchronized with the dispatch engine.",
      );
      onClose();
    } else {
      Alert.alert(
        "Update Failed",
        res.error || "Could not save profile changes.",
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Partner Profile & Live Range</Text>
            <Text style={styles.headerSubtitle}>
              Set coordinates & skills to receive orders in range
            </Text>
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <X size={20} color={ServenticaTokens.colors.brandNavy} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* PERSONAL DETAILS SECTION */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <User size={18} color={ServenticaTokens.colors.brandGoldText} />
              <Text style={styles.sectionTitle}>Partner Identity</Text>
            </View>

            <Text style={styles.inputLabel}>FULL NAME</Text>
            <TextInput
              style={styles.textInput}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
              placeholderTextColor={ServenticaTokens.colors.textMuted}
            />

            <Text style={styles.inputLabel}>PHONE NUMBER</Text>
            <TextInput
              style={styles.textInput}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              placeholderTextColor={ServenticaTokens.colors.textMuted}
            />
          </View>

          {/* GEOSPATIAL OPERATING BASE SECTION */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <MapPin size={18} color={ServenticaTokens.colors.serviceGreen} />
              <Text style={styles.sectionTitle}>
                Operating Base & Live Range
              </Text>
            </View>
            <Text style={styles.sectionHint}>
              Dispatch matches customers within this radius. Keep your GPS
              coordinates matching the customer&apos;s area.
            </Text>

            <TouchableOpacity
              style={styles.gpsSyncButton}
              onPress={handleUseCurrentGps}
              disabled={isDetectingGps}
              activeOpacity={0.8}
            >
              {isDetectingGps ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Navigation
                    size={16}
                    color="#FFFFFF"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.gpsSyncButtonText}>
                    SYNC DEVICE GPS LIVE
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.rowInputs}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.inputLabel}>LATITUDE</Text>
                <TextInput
                  style={styles.textInput}
                  value={latitude}
                  onChangeText={setLatitude}
                  keyboardType="numeric"
                  placeholder="30.343866"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.inputLabel}>LONGITUDE</Text>
                <TextInput
                  style={styles.textInput}
                  value={longitude}
                  onChangeText={setLongitude}
                  keyboardType="numeric"
                  placeholder="77.953231"
                />
              </View>
            </View>

            <Text style={styles.inputLabel}>AREA / LOCALITY SNIPPET</Text>
            <TextInput
              style={styles.textInput}
              value={addressSnippet}
              onChangeText={setAddressSnippet}
              placeholder="e.g. Bakhtawarpur Grant / Rajpur Road"
            />

            <Text style={styles.inputLabel}>CITY</Text>
            <TextInput
              style={styles.textInput}
              value={city}
              onChangeText={setCity}
              placeholder="Dehradun"
            />

            {/* COVERAGE RADIUS SELECTOR */}
            <Text style={styles.inputLabel}>
              DISPATCH COVERAGE RADIUS: {radiusKm} KM
            </Text>
            <View style={styles.radiusSelector}>
              {[5, 10, 15, 25, 40].map((km) => (
                <TouchableOpacity
                  key={km}
                  style={[
                    styles.radiusPill,
                    radiusKm === km && styles.radiusPillActive,
                  ]}
                  onPress={() => setRadiusKm(km)}
                >
                  <Text
                    style={[
                      styles.radiusPillText,
                      radiusKm === km && styles.radiusPillTextActive,
                    ]}
                  >
                    {km} km
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ACTIVE SERVICE SKILLS SECTION */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Layers size={18} color={ServenticaTokens.colors.brandNavy} />
                <Text style={[styles.sectionTitle, { marginLeft: 8 }]}>
                  Active Skills ({selectedSkills.length})
                </Text>
              </View>
              <TouchableOpacity onPress={handleSelectAllSkills}>
                <Text style={styles.selectAllText}>
                  {selectedSkills.length === allServices.length
                    ? "Deselect All"
                    : "Select All"}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.sectionHint}>
              You must have active skills enabled to receive order offers for
              that category.
            </Text>

            {isLoadingServices ? (
              <ActivityIndicator
                size="small"
                color={ServenticaTokens.colors.brandNavy}
                style={{ padding: 20 }}
              />
            ) : (
              <View style={styles.skillsList}>
                {allServices.map((service) => {
                  const isSelected = selectedSkills.includes(service.id);
                  return (
                    <TouchableOpacity
                      key={service.id}
                      style={[
                        styles.skillItem,
                        isSelected && styles.skillItemActive,
                      ]}
                      onPress={() => toggleSkill(service.id)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.skillCheckbox,
                          isSelected && styles.skillCheckboxActive,
                        ]}
                      >
                        {isSelected && (
                          <Check size={12} color="#FFFFFF" strokeWidth={3} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.skillName,
                            isSelected && styles.skillNameActive,
                          ]}
                        >
                          {service.name}
                        </Text>
                        <Text style={styles.skillCategory}>
                          {service.categoryName}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* BOTTOM SAVE BAR */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <CheckCircle2
                  size={18}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.saveButtonText}>SAVE & SYNC DISPATCH</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ServenticaTokens.colors.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 54,
    paddingBottom: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: ServenticaTokens.colors.cardBorder,
  },
  headerTitle: {
    fontFamily: "serif",
    fontSize: 18,
    fontWeight: "700",
    color: ServenticaTokens.colors.brandNavy,
  },
  headerSubtitle: {
    fontSize: 12,
    color: ServenticaTokens.colors.textMuted,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ServenticaTokens.colors.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.cardBorder,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: ServenticaTokens.colors.brandNavy,
    marginLeft: 8,
  },
  sectionHint: {
    fontSize: 12,
    color: ServenticaTokens.colors.textMuted,
    lineHeight: 17,
    marginBottom: 14,
  },
  selectAllText: {
    fontSize: 12,
    fontWeight: "600",
    color: ServenticaTokens.colors.brandGoldText,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: ServenticaTokens.colors.textMuted,
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: ServenticaTokens.colors.surfaceMuted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: ServenticaTokens.colors.brandNavy,
    fontWeight: "500",
  },
  rowInputs: {
    flexDirection: "row",
  },
  gpsSyncButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ServenticaTokens.colors.serviceGreen,
    borderRadius: 10,
    paddingVertical: 11,
    marginBottom: 12,
  },
  gpsSyncButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  radiusSelector: {
    flexDirection: "row",
    marginTop: 8,
    gap: 8,
  },
  radiusPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: ServenticaTokens.colors.surfaceMuted,
    alignItems: "center",
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.cardBorder,
  },
  radiusPillActive: {
    backgroundColor: ServenticaTokens.colors.brandNavy,
    borderColor: ServenticaTokens.colors.brandNavy,
  },
  radiusPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: ServenticaTokens.colors.brandNavy,
  },
  radiusPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  skillsList: {
    marginTop: 8,
  },
  skillItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.cardBorder,
    backgroundColor: "#FFFFFF",
    marginBottom: 8,
  },
  skillItemActive: {
    borderColor: ServenticaTokens.colors.brandNavy,
    backgroundColor: "#F8F9FA",
  },
  skillCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: ServenticaTokens.colors.cardBorder,
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  skillCheckboxActive: {
    backgroundColor: ServenticaTokens.colors.brandNavy,
    borderColor: ServenticaTokens.colors.brandNavy,
  },
  skillName: {
    fontSize: 13,
    fontWeight: "600",
    color: ServenticaTokens.colors.brandNavy,
  },
  skillNameActive: {
    fontWeight: "700",
  },
  skillCategory: {
    fontSize: 11,
    color: ServenticaTokens.colors.textMuted,
    marginTop: 1,
  },
  bottomBar: {
    padding: 16,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: ServenticaTokens.colors.cardBorder,
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ServenticaTokens.colors.brandNavy,
    borderRadius: 12,
    paddingVertical: 15,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
