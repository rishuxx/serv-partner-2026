import { supabase } from "./supabase";
import * as Location from "expo-location";
import { AppState, AppStateStatus } from "react-native";
import { PartnerDutyStatus } from "../types/partner.types";

export type DutyStatus = PartnerDutyStatus;

export interface PresenceState {
  status: DutyStatus;
  lastHeartbeat: string | null;
  latitude: number | null;
  longitude: number | null;
  lastHeartbeatSuccess: boolean;
}

type HeartbeatListener = (state: PresenceState) => void;

class PresenceService {
  private currentStatus: DutyStatus = "OFFLINE";
  private partnerId: string | null = null;
  private heartbeatTimer: any = null;
  private listeners: Set<HeartbeatListener> = new Set();
  private heartbeatInFlight: Promise<boolean> | null = null;
  private changingDuty = false;

  private state: PresenceState = {
    status: "OFFLINE",
    lastHeartbeat: null,
    latitude: null,
    longitude: null,
    lastHeartbeatSuccess: false,
  };

  constructor() {
    this.setupAppStateListener();
  }

  /**
   * Set partner ID and duty status
   */
  initialize(partnerId: string, initialStatus?: DutyStatus) {
    if (this.partnerId !== partnerId) {
      this.stopHeartbeatLoop();
      this.state = {
        status: "OFFLINE",
        lastHeartbeat: null,
        latitude: null,
        longitude: null,
        lastHeartbeatSuccess: false,
      };
    }
    this.partnerId = partnerId;
    const effectiveStatus = initialStatus || this.currentStatus || "OFFLINE";
    this.currentStatus = effectiveStatus;
    this.state.status = effectiveStatus;
    this.notify();

    if (effectiveStatus === "AVAILABLE") {
      this.sendHeartbeat().catch((err) =>
        console.warn("Initial heartbeat failed:", err),
      );
      this.startHeartbeatLoop();
    } else {
      this.stopHeartbeatLoop();
    }
  }

  /**
   * Subscribe to live heartbeat state updates
   */
  subscribe(listener: HeartbeatListener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l({ ...this.state }));
  }

  private setupAppStateListener() {
    AppState.addEventListener("change", (nextAppState: AppStateStatus) => {
      if (nextAppState === "active" && this.currentStatus === "AVAILABLE") {
        // App returned to foreground — immediately emit a fresh heartbeat ping
        this.sendHeartbeat().catch((err) =>
          console.warn("Foreground heartbeat warning:", err),
        );
      }
    });
  }

  /**
   * Test Supabase connectivity latency
   */
  async testSupabaseConnection(): Promise<{
    ok: boolean;
    latencyMs: number;
    error?: string;
  }> {
    const start = Date.now();
    try {
      const { error } = await supabase.from("services").select("id").limit(1);
      if (error)
        return {
          ok: false,
          latencyMs: Date.now() - start,
          error: error.message,
        };
      return { ok: true, latencyMs: Date.now() - start };
    } catch (err: any) {
      return { ok: false, latencyMs: Date.now() - start, error: err.message };
    }
  }

  /**
   * Set operational duty status and start/stop the periodic GPS heartbeat
   */
  async setDutyStatus(
    newStatus: DutyStatus,
    explicitPartnerId?: string,
  ): Promise<{ success: boolean; status: DutyStatus; error?: string }> {
    const partnerId = explicitPartnerId ?? this.partnerId;
    if (!partnerId || this.changingDuty) {
      return {
        success: false,
        status: this.currentStatus,
        error: "Duty status is unavailable. Try again.",
      };
    }

    this.changingDuty = true;
    try {
      await this.heartbeatInFlight;
      const coords =
        newStatus === "AVAILABLE" ? await this.getDeviceLocation(true) : null;
      if (newStatus === "AVAILABLE" && !coords) {
        return {
          success: false,
          status: this.currentStatus,
          error: "Enable location and wait for a GPS fix before going online.",
        };
      }

      const syncedStatus = await this.syncPresence(
        partnerId,
        newStatus,
        coords,
      );
      this.partnerId = partnerId;
      this.currentStatus = syncedStatus;
      this.state.status = syncedStatus;
      if (syncedStatus === "AVAILABLE") this.startHeartbeatLoop();
      else this.stopHeartbeatLoop();
      this.notify();
      return { success: true, status: syncedStatus };
    } catch (error) {
      return {
        success: false,
        status: this.currentStatus,
        error: error instanceof Error ? error.message : "Duty sync failed",
      };
    } finally {
      this.changingDuty = false;
    }
  }

  private async getDeviceLocation(requestPermission = false) {
    let permission = await Location.getForegroundPermissionsAsync();
    if (requestPermission && !permission.granted) {
      permission = await Location.requestForegroundPermissionsAsync();
    }
    if (!permission.granted) return null;

    const recent = await Location.getLastKnownPositionAsync({
      maxAge: 30_000,
      requiredAccuracy: 250,
    }).catch(() => null);
    if (recent) return recent.coords;

    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const fresh = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        new Promise<null>((resolve) => {
          timeout = setTimeout(() => resolve(null), 10_000);
        }),
      ]);
      return fresh?.coords ?? null;
    } finally {
      clearTimeout(timeout);
    }
  }

  private async syncPresence(
    partnerId: string,
    status: DutyStatus,
    coords: Pick<
      Location.LocationObjectCoords,
      "latitude" | "longitude" | "accuracy"
    > | null,
  ): Promise<DutyStatus> {
    const { data, error } = await supabase.rpc("rpc_set_partner_duty_status", {
      p_partner_id: partnerId,
      p_status: status,
      p_latitude: coords?.latitude ?? null,
      p_longitude: coords?.longitude ?? null,
      p_accuracy: coords?.accuracy ?? null,
    });
    if (error || !data?.success)
      throw new Error(
        error?.message ?? data?.message ?? "Presence sync failed",
      );

    this.state.lastHeartbeat = data.synced_at ?? new Date().toISOString();
    this.state.lastHeartbeatSuccess = true;
    if (coords) {
      this.state.latitude = coords.latitude;
      this.state.longitude = coords.longitude;
    }
    return data.status ?? status;
  }

  /**
   * Periodic Heartbeat Loop (Runs every 45 seconds when AVAILABLE)
   */
  private startHeartbeatLoop() {
    this.stopHeartbeatLoop();
    // Schedule every 45 seconds (PostgreSQL dispatch engine requires <= 5 or 10 min)
    this.heartbeatTimer = setInterval(() => {
      if (
        AppState.currentState === "active" &&
        this.currentStatus === "AVAILABLE"
      ) {
        this.sendHeartbeat().catch((err) =>
          console.warn("Periodic heartbeat failed:", err),
        );
      }
    }, 45000);
  }

  private stopHeartbeatLoop() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /**
   * Capture high-precision GPS position and push heartbeat to Supabase
   */
  sendHeartbeat(): Promise<boolean> {
    const partnerId = this.partnerId;
    if (!partnerId || this.changingDuty || this.currentStatus !== "AVAILABLE")
      return Promise.resolve(false);
    if (this.heartbeatInFlight) return this.heartbeatInFlight;

    this.heartbeatInFlight = this.refreshHeartbeat(partnerId).finally(() => {
      this.heartbeatInFlight = null;
    });
    return this.heartbeatInFlight;
  }

  private async refreshHeartbeat(partnerId: string): Promise<boolean> {
    try {
      const coords = await this.getDeviceLocation();
      if (this.partnerId !== partnerId || this.changingDuty) return false;
      if (!coords) throw new Error("No recent device location");
      await this.syncPresence(partnerId, "AVAILABLE", coords);
      this.notify();
      return true;
    } catch (error) {
      console.warn("[PresenceService] Heartbeat failed:", error);
      this.state.lastHeartbeatSuccess = false;
      this.notify();
      return false;
    }
  }

  // Persist explicit GPS fixes even when the partner is offline or busy.
  async updateLocation(
    latitude: number,
    longitude: number,
    accuracy = 10,
  ): Promise<boolean> {
    const partnerId = this.partnerId;
    if (!partnerId || !Number.isFinite(latitude) || !Number.isFinite(longitude))
      return false;

    try {
      await this.heartbeatInFlight;
      const status = await this.syncPresence(partnerId, this.currentStatus, {
        latitude,
        longitude,
        accuracy,
      });
      if (this.partnerId !== partnerId) return false;
      this.currentStatus = status;
      this.state.status = status;
      this.notify();
      return true;
    } catch (error) {
      console.warn("[PresenceService] Location sync failed:", error);
      this.state.lastHeartbeatSuccess = false;
      this.notify();
      return false;
    }
  }

  reset() {
    this.stopHeartbeatLoop();
    this.partnerId = null;
    this.currentStatus = "OFFLINE";
    this.state = {
      status: "OFFLINE",
      lastHeartbeat: null,
      latitude: null,
      longitude: null,
      lastHeartbeatSuccess: false,
    };
    this.notify();
  }

  getStatus(): DutyStatus {
    return this.currentStatus;
  }

  getState(): PresenceState {
    return { ...this.state };
  }
}

export const presenceService = new PresenceService();
