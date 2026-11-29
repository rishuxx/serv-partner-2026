import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import {
  Navigation,
  Compass,
  MapPin,
  Clock,
  ExternalLink,
  RotateCw,
  Zap,
} from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';

interface MapboxNavigationCardProps {
  partnerLat?: number | null;
  partnerLng?: number | null;
  customerLat?: number | null;
  customerLng?: number | null;
  customerAddress: string;
  onOpenExternalMaps: () => void;
}

export const MapboxNavigationCard: React.FC<MapboxNavigationCardProps> = ({
  partnerLat,
  partnerLng,
  customerLat,
  customerLng,
  customerAddress,
  onOpenExternalMaps,
}) => {
  const [routePolyline, setRoutePolyline] = useState<string | null>(null);
  const [etaMins, setEtaMins] = useState<number | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [nextInstruction, setNextInstruction] = useState<string>('Calculating fastest route...');
  const [distanceToManeuver, setDistanceToManeuver] = useState<string>('');
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '';

  // Fetch optimal fastest driving route from Mapbox Directions API
  const fetchDrivingRoute = useCallback(async () => {
    if (!partnerLat || !partnerLng || !customerLat || !customerLng) {
      setRoutePolyline(null);
      setEtaMins(null);
      setDistanceKm(null);
      setNextInstruction('Resolving real-time GPS coordinates...');
      return;
    }

    try {
      setIsLoadingRoute(true);
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${partnerLng},${partnerLat};${customerLng},${customerLat}?geometries=polyline&overview=full&steps=true&access_token=${MAPBOX_TOKEN}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        setRoutePolyline(route.geometry);

        // Distance in kilometers
        const dist = (route.distance / 1000).toFixed(1);
        setDistanceKm(Number(dist));

        // Travel duration in minutes
        const duration = Math.max(1, Math.round(route.duration / 60));
        setEtaMins(duration);

        // First step maneuver instruction
        const firstStep = route.legs?.[0]?.steps?.[0];
        if (firstStep) {
          const instruction =
            firstStep.maneuver?.instruction || 'Continue straight along route';
          setNextInstruction(instruction);

          const stepDist = Math.round(firstStep.distance || 0);
          if (stepDist >= 1000) {
            setDistanceToManeuver(`${(stepDist / 1000).toFixed(1)}km`);
          } else {
            setDistanceToManeuver(`${Math.max(50, stepDist)}m`);
          }
        }
      } else {
        setNextInstruction('Head towards customer destination');
      }
    } catch (err) {
      console.warn('[MapboxNavigationCard] Error fetching fastest driving route:', err);
      setNextInstruction('Proceed to customer destination');
    } finally {
      setIsLoadingRoute(false);
    }
  }, [partnerLat, partnerLng, customerLat, customerLng, MAPBOX_TOKEN]);

  useEffect(() => {
    fetchDrivingRoute();
  }, [fetchDrivingRoute, refreshKey]);

  const hasValidCoords = Boolean(partnerLat && partnerLng && customerLat && customerLng);

  // Construct Mapbox Static Image URL dynamically when valid coordinates exist
  let mapboxStaticUrl: string | null = null;
  if (hasValidCoords && partnerLat && partnerLng && customerLat && customerLng) {
    const partnerPin = `pin-s-car+6D28D9(${partnerLng},${partnerLat})`;
    const customerPin = `pin-s-home+10B981(${customerLng},${customerLat})`;
    const pathOverlay = routePolyline
      ? `path-5+7C3AED(${encodeURIComponent(routePolyline)}),`
      : '';

    mapboxStaticUrl = `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/${pathOverlay}${partnerPin},${customerPin}/auto/600x340@2x?padding=45,45,45,45&access_token=${MAPBOX_TOKEN}`;
  } else if (customerLat && customerLng) {
    const customerPin = `pin-s-home+10B981(${customerLng},${customerLat})`;
    mapboxStaticUrl = `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/${customerPin}/${customerLng},${customerLat},15,0/600x340@2x?access_token=${MAPBOX_TOKEN}`;
  }

  return (
    <View style={styles.cardContainer}>
      {/* TOP TURN-BY-TURN NAVIGATION HUD */}
      <View style={styles.hudBanner}>
        <View style={styles.hudIconCircle}>
          <Navigation size={18} color="#FFFFFF" />
        </View>
        <View style={styles.hudTextCol}>
          <Text style={styles.hudManeuverText} numberOfLines={1}>
            {distanceToManeuver ? `In ${distanceToManeuver}, ${nextInstruction}` : nextInstruction}
          </Text>
          <View style={styles.hudMetaRow}>
            {etaMins != null && (
              <View style={styles.hudMetaItem}>
                <Clock size={12} color="#DDD6FE" style={{ marginRight: 3 }} />
                <Text style={styles.hudMetaText}>ETA {etaMins} mins</Text>
              </View>
            )}
            {distanceKm != null && (
              <View style={styles.hudMetaItem}>
                <Compass size={12} color="#DDD6FE" style={{ marginRight: 3 }} />
                <Text style={styles.hudMetaText}>{distanceKm} km remaining</Text>
              </View>
            )}
            {etaMins == null && distanceKm == null && (
              <Text style={styles.hudMetaText}>Dynamic Live Navigation</Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => setRefreshKey((k) => k + 1)}
          disabled={isLoadingRoute}
          activeOpacity={0.7}
        >
          {isLoadingRoute ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <RotateCw size={16} color="#DDD6FE" />
          )}
        </TouchableOpacity>
      </View>

      {/* MAP CANVAS */}
      <View style={styles.mapCanvas}>
        {mapboxStaticUrl ? (
          <Image
            source={{ uri: mapboxStaticUrl }}
            style={styles.mapImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.mapImage, styles.mapLoadingContainer]}>
            <ActivityIndicator size="large" color={ServenticaTokens.colors.purplePrimary} />
            <Text style={styles.mapLoadingText}>Acquiring dynamic live GPS route...</Text>
          </View>
        )}

        {/* Live GPS Pulse Badge */}
        <View style={styles.liveGpsBadge}>
          <View style={styles.liveGpsDot} />
          <Text style={styles.liveGpsText}>Mapbox Live GPS</Text>
        </View>

        {/* Fastest Route Indicator */}
        <View style={styles.fastestRouteBadge}>
          <Zap size={11} color="#FFFFFF" style={{ marginRight: 3 }} />
          <Text style={styles.fastestRouteText}>Fastest Route</Text>
        </View>

        {/* Direct Google Maps Turn-by-Turn Navigation Button */}
        <TouchableOpacity
          style={styles.fullNavButton}
          onPress={onOpenExternalMaps}
          activeOpacity={0.85}
        >
          <ExternalLink size={14} color="#0F172A" style={{ marginRight: 4 }} />
          <Text style={styles.fullNavButtonText}>Google Maps</Text>
        </TouchableOpacity>
      </View>

      {/* DESTINATION FOOTER */}
      <View style={styles.footerRow}>
        <View style={styles.pinCircle}>
          <MapPin size={16} color="#10B981" />
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.destLabel}>CUSTOMER DESTINATION</Text>
          <Text style={styles.destAddress} numberOfLines={1}>
            {customerAddress}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#2E1065',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  hudBanner: {
    backgroundColor: ServenticaTokens.colors.purpleDeep,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  hudIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ServenticaTokens.colors.purplePrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  hudTextCol: {
    flex: 1,
  },
  hudManeuverText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 13,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  hudMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hudMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  hudMetaText: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 11,
    color: '#DDD6FE',
  },
  refreshButton: {
    padding: 6,
    marginLeft: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapCanvas: {
    height: 210,
    width: '100%',
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  mapImage: {
    width: '100%',
    height: '100%',
  },
  liveGpsBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 1,
  },
  liveGpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  liveGpsText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 10,
    color: '#0F172A',
  },
  fastestRouteBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(109, 40, 217, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    elevation: 1,
  },
  fastestRouteText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 10,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  fullNavButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    elevation: 3,
  },
  fullNavButtonText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: '#0F172A',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  pinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destLabel: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 10,
    color: '#64748B',
    letterSpacing: 0.5,
  },
  destAddress: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#0F172A',
  },
  mapLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  mapLoadingText: {
    marginTop: 10,
    fontFamily: 'Lexend_500Medium',
    fontSize: 12,
    color: '#64748B',
  },
});
