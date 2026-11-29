import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
  Platform,
  Alert,
} from "react-native";
import * as Location from "expo-location";
import {
  MapPin,
  Phone,
  Navigation,
  Clock,
  CheckCircle2,
  AlertCircle,
  Shield,
  Layers,
  ChevronRight,
  KeyRound,
  ShieldCheck,
  MessageSquare,
} from "lucide-react-native";
import { ServenticaTokens } from "../theme/colors";
import { dispatchService } from "../services/dispatch.service";
import { alertService } from "../services/alert.service";
import { supabase } from "../services/supabase";
import { presenceService } from "../services/presence.service";
import { DoorstepOtpModal } from "../components/dispatch/DoorstepOtpModal";
import { BookingChatModal } from "../components/chat/BookingChatModal";
import { MapboxNavigationCard } from "../components/navigation/MapboxNavigationCard";

export interface ActiveJobData {
  bookingId: string;
  bookingNumber: string;
  serviceName: string;
  customerName: string;
  customerPhone?: string;
  addressSnippet: string;
  latitude?: number;
  longitude?: number;
  totalAmount: number;
  status:
    | "PARTNER_ACCEPTED"
    | "PARTNER_EN_ROUTE"
    | "PARTNER_ARRIVED"
    | "SERVICE_STARTED"
    | "SERVICE_COMPLETED";
}

interface ActiveJobScreenProps {
  job: ActiveJobData;
  partnerId?: string;
  partnerName?: string;
  onJobCompleted: () => void;
  onRefresh: () => void;
}

const LIFECYCLE_STEPS = [
  { key: "PARTNER_ACCEPTED", label: "Accepted", step: 1 },
  { key: "PARTNER_EN_ROUTE", label: "En Route", step: 2 },
  { key: "PARTNER_ARRIVED", label: "Arrived", step: 3 },
  { key: "SERVICE_STARTED", label: "In Progress", step: 4 },
  { key: "SERVICE_COMPLETED", label: "Completed", step: 5 },
];

export const ActiveJobScreen: React.FC<ActiveJobScreenProps> = ({
  job,
  partnerId: propPartnerId,
  partnerName: propPartnerName,
  onJobCompleted,
  onRefresh,
}) => {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isOtpModalVisible, setIsOtpModalVisible] = useState(false);
  const [isChatModalVisible, setIsChatModalVisible] = useState(false);

  // Dynamic real GPS & resolved customer coordinates (no hardcoding)
  const [currentPartnerCoords, setCurrentPartnerCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(() => {
    const p = presenceService.getState();
    if (p.latitude && p.longitude) {
      return { latitude: p.latitude, longitude: p.longitude };
    }
    return null;
  });

  const [resolvedCustomerCoords, setResolvedCustomerCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(() => {
    if (job.latitude && job.longitude) {
      return {
        latitude: Number(job.latitude),
        longitude: Number(job.longitude),
      };
    }
    const addrLat = (job as any).address?.latitude;
    const addrLng = (job as any).address?.longitude;
    if (addrLat && addrLng) {
      return { latitude: Number(addrLat), longitude: Number(addrLng) };
    }
    return null;
  });

  const effectivePartnerId =
    propPartnerId ||
    dispatchService.getPartnerId() ||
    "p1000000-0000-0000-0000-000000000001";
  const effectivePartnerName = propPartnerName || "Serventica Specialist";

  // Actively resolve real customer destination coordinates if not already present
  useEffect(() => {
    let isMounted = true;

    const resolveCoordinates = async () => {
      // 1. Check if job already has coordinates
      if (job.latitude && job.longitude) {
        if (isMounted) {
          setResolvedCustomerCoords({
            latitude: Number(job.latitude),
            longitude: Number(job.longitude),
          });
        }
        return;
      }

      const addrLat = (job as any).address?.latitude;
      const addrLng = (job as any).address?.longitude;
      if (addrLat && addrLng) {
        if (isMounted) {
          setResolvedCustomerCoords({
            latitude: Number(addrLat),
            longitude: Number(addrLng),
          });
        }
        return;
      }

      // 2. Geocode customer address snippet dynamically using Mapbox Geocoding API
      const addressQuery =
        job.addressSnippet ||
        (job as any).address?.formattedAddress ||
        (job as any).address?.addressLine1;

      if (!addressQuery || addressQuery === "Customer Location") return;

      try {
        const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '';
        const geoUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          addressQuery,
        )}.json?access_token=${token}&limit=1`;

        const res = await fetch(geoUrl);
        const data = await res.json();
        if (data.features && data.features.length > 0) {
          const [lng, lat] = data.features[0].center;
          if (isMounted && lat && lng) {
            setResolvedCustomerCoords({ latitude: lat, longitude: lng });
            return;
          }
        }
      } catch (err) {
        console.warn("[ActiveJobScreen] Mapbox geocoding error:", err);
      }

      // 3. Fallback to Expo Location geocoding if Mapbox is unavailable
      try {
        const results = await Location.geocodeAsync(addressQuery);
        if (results && results.length > 0 && isMounted) {
          setResolvedCustomerCoords({
            latitude: results[0].latitude,
            longitude: results[0].longitude,
          });
        }
      } catch (expoGeoErr) {
        console.warn(
          "[ActiveJobScreen] Expo geocode fallback notice:",
          expoGeoErr,
        );
      }
    };

    resolveCoordinates();

    return () => {
      isMounted = false;
    };
  }, [job.latitude, job.longitude, job.addressSnippet]);

  // Actively acquire live partner GPS coordinates
  useEffect(() => {
    let isMounted = true;
    let locationSubscription: Location.LocationSubscription | null = null;

    const fetchPartnerPosition = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === "granted") {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          if (isMounted) {
            setCurrentPartnerCoords({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
          }
        }

        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 25,
            timeInterval: 10000,
          },
          (position) => {
            if (!isMounted) return;
            const { latitude, longitude, accuracy } = position.coords;
            setCurrentPartnerCoords({ latitude, longitude });
            void presenceService.updateLocation(
              latitude,
              longitude,
              accuracy ?? 10,
            );
          },
        );
        if (!isMounted) locationSubscription.remove();
      } catch (posErr) {
        console.warn("[ActiveJobScreen] Error acquiring live GPS:", posErr);
      }
    };

    fetchPartnerPosition();

    const unsubPresence = presenceService.subscribe((state) => {
      if (state.latitude && state.longitude && isMounted) {
        setCurrentPartnerCoords({
          latitude: state.latitude,
          longitude: state.longitude,
        });
      }
    });

    return () => {
      isMounted = false;
      locationSubscription?.remove();
      unsubPresence();
    };
  }, []);

  const accurateServiceName = job.serviceName || "Home Service";

  // Live Location & Status Realtime Broadcast to Customer
  useEffect(() => {
    if (!job?.bookingId) return;

    const channelNames = [
      `order_${job.bookingId}_tracking`,
      ...(job.bookingNumber ? [`order_${job.bookingNumber}_tracking`] : []),
    ];

    const broadcastLiveLocation = async () => {
      try {
        const presence = presenceService.getState();
        let lat = presence.latitude;
        let lng = presence.longitude;

        if (!lat || !lng) {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === "granted") {
            const pos = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
          }
        }

        if (lat && lng) {
          // Keep database partner presence session up to date
          presenceService.updateLocation(lat, lng).catch(() => {});

          const locPayload = {
            latitude: lat,
            longitude: lng,
            bookingId: job.bookingId,
            bookingNumber: job.bookingNumber,
            status: job.status,
            timestamp: Date.now(),
          };

          for (const ch of channels) {
            ch.send({
              type: "broadcast",
              event: "PARTNER_LOCATION_UPDATE",
              payload: locPayload,
            }).catch(() => {});
          }
        }
      } catch (err) {}
    };

    const channels = channelNames.map((name) => {
      const ch = supabase.channel(name, {
        config: { broadcast: { self: false, ack: true } },
      });

      ch.subscribe((status) => {
        if (status === "SUBSCRIBED") {
          // Immediately broadcast real-time GPS location while joining the room
          broadcastLiveLocation();
          ch.send({
            type: "broadcast",
            event: "PARTNER_ROOM_JOINED",
            payload: {
              bookingId: job.bookingId,
              bookingNumber: job.bookingNumber,
              partnerId: effectivePartnerId,
              partnerName: effectivePartnerName,
              timestamp: Date.now(),
            },
          }).catch(() => {});
        }
      });

      return ch;
    });

    // Regular GPS pulse every 3.5 seconds
    const interval = setInterval(broadcastLiveLocation, 3500);

    return () => {
      clearInterval(interval);
      channels.forEach((ch) => supabase.removeChannel(ch));
    };
  }, [job?.bookingId, job?.bookingNumber, job?.status]);

  const getNextStatus = (currentStatus: string): string | null => {
    switch (currentStatus) {
      case "PARTNER_ACCEPTED":
        return "PARTNER_EN_ROUTE";
      case "PARTNER_EN_ROUTE":
        return "PARTNER_ARRIVED";
      case "PARTNER_ARRIVED":
        return "SERVICE_STARTED";
      case "SERVICE_STARTED":
        return "SERVICE_COMPLETED";
      default:
        return null;
    }
  };

  const getNextActionLabel = (currentStatus: string): string => {
    switch (currentStatus) {
      case "PARTNER_ACCEPTED":
        return "I AM EN ROUTE";
      case "PARTNER_EN_ROUTE":
        return "I HAVE ARRIVED AT LOCATION";
      case "PARTNER_ARRIVED":
        return "VERIFY DOORSTEP OTP";
      case "SERVICE_STARTED":
        return "COMPLETE SERVICE";
      default:
        return "JOB COMPLETED";
    }
  };

  const handleOtpVerifiedSuccess = () => {
    setIsOtpModalVisible(false);

    // Broadcast status update directly to both customer channels for zero latency
    const targetChannels = [
      `order_${job.bookingId}_tracking`,
      ...(job.bookingNumber ? [`order_${job.bookingNumber}_tracking`] : []),
    ];

    targetChannels.forEach((chName) => {
      try {
        const ch = supabase.channel(chName);
        ch.send({
          type: "broadcast",
          event: "TRACKING_STATUS_UPDATE",
          payload: {
            status: "SERVICE_STARTED",
            bookingId: job.bookingId,
            bookingNumber: job.bookingNumber,
            timestamp: Date.now(),
          },
        });
      } catch (e) {}
    });

    onRefresh();
  };

  const handleAdvanceStatus = async () => {
    // When partner has arrived at doorstep, show Doorstep OTP Verification Modal
    if (job.status === "PARTNER_ARRIVED") {
      setIsOtpModalVisible(true);
      return;
    }

    const nextStatus = getNextStatus(job.status);
    if (!nextStatus) return;

    setIsTransitioning(true);
    try {
      const res = await dispatchService.transitionJobStatus(
        job.bookingId,
        nextStatus,
      );
      if (res.success) {
        alertService.triggerSuccessNotification();

        // Broadcast status update directly to both customer channels for zero latency
        const targetChannels = [
          `order_${job.bookingId}_tracking`,
          ...(job.bookingNumber ? [`order_${job.bookingNumber}_tracking`] : []),
        ];

        targetChannels.forEach((chName) => {
          try {
            const ch = supabase.channel(chName);
            ch.send({
              type: "broadcast",
              event: "TRACKING_STATUS_UPDATE",
              payload: {
                status: nextStatus,
                bookingId: job.bookingId,
                bookingNumber: job.bookingNumber,
                timestamp: Date.now(),
              },
            });
          } catch (e) {}
        });

        if (nextStatus === "SERVICE_COMPLETED") {
          onJobCompleted();
        } else {
          onRefresh();
        }
      } else {
        alertService.triggerWarningNotification();
        alert(res.error || "Failed to update job status");
      }
    } catch (err: any) {
      alert(err.message || "Network transition error");
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleCancelJob = () => {
    Alert.alert(
      "Cancel Assignment",
      "Are you sure you want to cancel this order? This may affect your partner acceptance score.",
      [
        { text: "Keep Job", style: "cancel" },
        {
          text: "Yes, Cancel Order",
          style: "destructive",
          onPress: async () => {
            setIsTransitioning(true);
            try {
              const res = await dispatchService.cancelJob(
                job.bookingId,
                "CANCELLED_BY_PARTNER",
              );
              if (res.success) {
                // Broadcast cancellation to customer immediately
                const targetChannels = [
                  `order_${job.bookingId}_tracking`,
                  ...(job.bookingNumber
                    ? [`order_${job.bookingNumber}_tracking`]
                    : []),
                ];
                targetChannels.forEach((chName) => {
                  try {
                    const ch = supabase.channel(chName);
                    ch.send({
                      type: "broadcast",
                      event: "TRACKING_STATUS_UPDATE",
                      payload: {
                        status: "CANCELLED_BY_PARTNER",
                        bookingId: job.bookingId,
                        bookingNumber: job.bookingNumber,
                      },
                    });
                  } catch (e) {}
                });

                onJobCompleted();
              } else {
                Alert.alert(
                  "Cancellation Error",
                  res.error || "Unable to cancel job.",
                );
              }
            } catch (e: any) {
              Alert.alert("Error", e.message || "Network error");
            } finally {
              setIsTransitioning(false);
            }
          },
        },
      ],
    );
  };

  const handleOpenMaps = () => {
    const destLat = resolvedCustomerCoords?.latitude ?? job.latitude;
    const destLng = resolvedCustomerCoords?.longitude ?? job.longitude;
    const pLat =
      currentPartnerCoords?.latitude ?? presenceService.getState().latitude;
    const pLng =
      currentPartnerCoords?.longitude ?? presenceService.getState().longitude;

    if (destLat && destLng) {
      const originQuery = pLat && pLng ? `&origin=${pLat},${pLng}` : "";
      const url = `https://www.google.com/maps/dir/?api=1${originQuery}&destination=${destLat},${destLng}&travelmode=driving`;
      Linking.openURL(url).catch(() => {
        const destQuery = job.addressSnippet || `${destLat},${destLng}`;
        Linking.openURL(
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destQuery)}`,
        );
      });
    } else {
      const destQuery = job.addressSnippet || "Customer Location";
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destQuery)}`,
      );
    }
  };

  const handleCallCustomer = () => {
    if (job.customerPhone) {
      Linking.openURL(`tel:${job.customerPhone}`);
    } else {
      alert("Customer communication channel available upon arrival.");
    }
  };

  const nextStatus = getNextStatus(job.status);
  const actionLabel = getNextActionLabel(job.status);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* STATUS BANNER */}
      <View style={styles.statusBanner}>
        <View style={styles.statusBadge}>
          <Clock size={14} color={ServenticaTokens.colors.brandGoldText} />
          <Text style={styles.statusBadgeText}>ACTIVE ASSIGNMENT</Text>
        </View>
        <Text style={styles.bookingNumber}>#{job.bookingNumber}</Text>
      </View>

      {/* SERVICE SUMMARY CARD */}
      <View style={styles.card}>
        <Text style={styles.serviceTitle}>{accurateServiceName}</Text>

        {/* STEPPER PROGRESS */}
        <View style={styles.stepperRow}>
          {LIFECYCLE_STEPS.map((s, idx) => {
            const currentStepIdx = LIFECYCLE_STEPS.findIndex(
              (st) => st.key === job.status,
            );
            const isCompleted = idx <= currentStepIdx;
            return (
              <View key={s.key} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    isCompleted
                      ? styles.stepCircleCompleted
                      : styles.stepCirclePending,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepNumber,
                      isCompleted
                        ? styles.stepNumberCompleted
                        : styles.stepNumberPending,
                    ]}
                  >
                    {idx + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isCompleted
                      ? styles.stepLabelActive
                      : styles.stepLabelPending,
                  ]}
                  numberOfLines={1}
                >
                  {s.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* EMBEDDED MAPBOX IN-APP NAVIGATION & DIRECTIONS */}
      <MapboxNavigationCard
        partnerLat={
          currentPartnerCoords?.latitude ?? presenceService.getState().latitude
        }
        partnerLng={
          currentPartnerCoords?.longitude ??
          presenceService.getState().longitude
        }
        customerLat={resolvedCustomerCoords?.latitude ?? job.latitude}
        customerLng={resolvedCustomerCoords?.longitude ?? job.longitude}
        customerAddress={
          job.addressSnippet ||
          (job as any).address?.formattedAddress ||
          "Customer Location"
        }
        onOpenExternalMaps={handleOpenMaps}
      />

      {/* CUSTOMER & LOCATION CARD */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>CUSTOMER & LOCATION</Text>

        <View style={styles.infoRow}>
          <MapPin size={20} color={ServenticaTokens.colors.serviceGreen} />
          <View style={styles.infoCol}>
            <Text style={styles.infoTitle}>Service Address</Text>
            <Text style={styles.infoBody}>{job.addressSnippet}</Text>
          </View>
        </View>

        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            style={styles.actionBtnOutline}
            onPress={handleOpenMaps}
            activeOpacity={0.8}
          >
            <Navigation
              size={15}
              color={ServenticaTokens.colors.brandGoldText}
            />
            <Text style={styles.actionBtnOutlineText}>Maps</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtnOutline}
            onPress={handleCallCustomer}
            activeOpacity={0.8}
          >
            <Phone size={15} color={ServenticaTokens.colors.serviceGreen} />
            <Text style={styles.actionBtnOutlineText}>Call</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtnOutline, styles.actionBtnChat]}
            onPress={() => setIsChatModalVisible(true)}
            activeOpacity={0.8}
          >
            <MessageSquare
              size={15}
              color={ServenticaTokens.colors.brandGoldText}
            />
            <Text
              style={[
                styles.actionBtnOutlineText,
                { color: ServenticaTokens.colors.brandGoldText },
              ]}
            >
              Chat
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SAFETY & FULFILLMENT GUIDELINES */}
      <View style={styles.card}>
        <View style={styles.safetyHeader}>
          <Shield size={16} color={ServenticaTokens.colors.brandNavy} />
          <Text style={styles.safetyTitle}>
            Serventica Fulfillment Standard
          </Text>
        </View>
        <Text style={styles.safetyText}>
          Wear your partner uniform badge. Verify the customer before starting
          work. Tap the button below at each stage so customer tracking updates
          authoritatively.
        </Text>
      </View>

      {/* ADVANCE LIFECYCLE ACTION BUTTON */}
      {nextStatus && (
        <TouchableOpacity
          style={[
            styles.mainActionBtn,
            job.status === "PARTNER_ARRIVED" && styles.mainActionBtnOtp,
          ]}
          onPress={handleAdvanceStatus}
          disabled={isTransitioning}
          activeOpacity={0.85}
        >
          {isTransitioning ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              {job.status === "PARTNER_ARRIVED" && (
                <KeyRound
                  size={18}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
              )}
              <Text style={styles.mainActionText}>{actionLabel}</Text>
              <ChevronRight
                size={18}
                color="#FFFFFF"
                style={{ marginLeft: 6 }}
              />
            </>
          )}
        </TouchableOpacity>
      )}

      {/* CANCEL ASSIGNMENT BUTTON */}
      <TouchableOpacity
        style={styles.cancelJobBtn}
        onPress={handleCancelJob}
        disabled={isTransitioning}
        activeOpacity={0.7}
      >
        <Text style={styles.cancelJobBtnText}>Cancel Assignment</Text>
      </TouchableOpacity>

      {/* DOORSTEP START CODE VERIFICATION MODAL */}
      <DoorstepOtpModal
        visible={isOtpModalVisible}
        bookingId={job.bookingId}
        bookingNumber={job.bookingNumber}
        customerName={job.customerName}
        onClose={() => setIsOtpModalVisible(false)}
        onSuccess={handleOtpVerifiedSuccess}
      />

      {/* REAL-TIME IN-APP CHAT MODAL */}
      <BookingChatModal
        visible={isChatModalVisible}
        bookingId={job.bookingId}
        bookingNumber={job.bookingNumber}
        partnerId={effectivePartnerId}
        partnerName={effectivePartnerName}
        customerName={job.customerName}
        onClose={() => setIsChatModalVisible(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ServenticaTokens.colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  statusBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ServenticaTokens.colors.brandGoldSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: ServenticaTokens.radii.sm,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.borderGold,
  },
  statusBadgeText: {
    fontFamily: "Lexend_700Bold",
    fontSize: 10,
    color: ServenticaTokens.colors.brandGoldText,
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  bookingNumber: {
    fontFamily: "Lexend_700Bold",
    fontSize: 13,
    color: ServenticaTokens.colors.textMuted,
  },
  card: {
    backgroundColor: ServenticaTokens.colors.surface,
    borderRadius: ServenticaTokens.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  serviceTitle: {
    fontFamily: "Lexend_700Bold",
    fontSize: 18,
    color: ServenticaTokens.colors.textPrimary,
  },
  payoutText: {
    fontFamily: "Lexend_600SemiBold",
    fontSize: 14,
    color: ServenticaTokens.colors.serviceGreen,
    marginTop: 4,
    marginBottom: 14,
  },
  stepperRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: ServenticaTokens.colors.surfaceBorder,
  },
  stepItem: {
    alignItems: "center",
    flex: 1,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  stepCircleCompleted: {
    backgroundColor: ServenticaTokens.colors.serviceGreen,
  },
  stepCirclePending: {
    backgroundColor: ServenticaTokens.colors.surfaceBorder,
  },
  stepNumber: {
    fontFamily: "Lexend_700Bold",
    fontSize: 11,
  },
  stepNumberCompleted: {
    color: "#FFFFFF",
  },
  stepNumberPending: {
    color: ServenticaTokens.colors.textMuted,
  },
  stepLabel: {
    fontFamily: "Lexend_500Medium",
    fontSize: 9,
    textAlign: "center",
  },
  stepLabelActive: {
    color: ServenticaTokens.colors.textPrimary,
  },
  stepLabelPending: {
    color: ServenticaTokens.colors.textMuted,
  },
  sectionHeader: {
    fontFamily: "Lexend_700Bold",
    fontSize: 11,
    color: ServenticaTokens.colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  infoCol: {
    marginLeft: 10,
    flex: 1,
  },
  infoTitle: {
    fontFamily: "Lexend_600SemiBold",
    fontSize: 12,
    color: ServenticaTokens.colors.textPrimary,
  },
  infoBody: {
    fontFamily: "Lexend_400Regular",
    fontSize: 13,
    color: ServenticaTokens.colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtnOutline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: ServenticaTokens.radii.md,
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    backgroundColor: ServenticaTokens.colors.surfaceElevated,
    gap: 6,
  },
  actionBtnOutlineText: {
    fontFamily: "Lexend_600SemiBold",
    fontSize: 12,
    color: ServenticaTokens.colors.textPrimary,
  },
  actionBtnChat: {
    borderColor: ServenticaTokens.colors.borderGold,
    backgroundColor: ServenticaTokens.colors.brandGoldSubtle,
  },
  safetyHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 6,
  },
  safetyTitle: {
    fontFamily: "Lexend_600SemiBold",
    fontSize: 13,
    color: ServenticaTokens.colors.brandNavy,
  },
  safetyText: {
    fontFamily: "Lexend_400Regular",
    fontSize: 12,
    color: ServenticaTokens.colors.textSecondary,
    lineHeight: 18,
  },
  mainActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ServenticaTokens.colors.serviceGreen,
    paddingVertical: 16,
    borderRadius: ServenticaTokens.radii.md,
    marginTop: 8,
    shadowColor: ServenticaTokens.colors.serviceGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  mainActionBtnOtp: {
    backgroundColor: "#7C3AED",
    shadowColor: "#7C3AED",
  },
  mainActionText: {
    fontFamily: "Lexend_700Bold",
    fontSize: 15,
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  cancelJobBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    marginTop: 10,
    borderRadius: ServenticaTokens.radii.md,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    backgroundColor: "rgba(239, 68, 68, 0.05)",
  },
  cancelJobBtnText: {
    fontFamily: "Lexend_600SemiBold",
    fontSize: 13,
    color: "#EF4444",
  },
});
