import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MapPin, Navigation, Check } from 'lucide-react-native';
import * as Location from 'expo-location';

const CITIES = ['Bengaluru', 'Dehradun', 'Delhi NCR', 'Mumbai', 'Hyderabad'];

const OPERATING_ZONES: Record<string, string[]> = {
  Bengaluru: ['Central (Koramangala / Indiranagar)', 'South (HSR / Jayanagar)', 'East (Whitefield / Marathahalli)', 'North (Hebbal / Yelahanka)'],
  Dehradun: ['Central (Rajpur Rd / Clock Tower)', 'West (Vikasnagar / Premnagar)', 'East (Dharampur / Raipur)', 'South (Patel Nagar / ISBT)'],
  'Delhi NCR': ['South Delhi', 'Gurugram Central', 'Noida Expressway', 'West Delhi'],
  Mumbai: ['South Mumbai', 'Bandra / Andheri West', 'Powai / Thane', 'Navi Mumbai'],
  Hyderabad: ['Hitec City / Gachibowli', 'Jubilee Hills / Banjara Hills', 'Secunderabad', 'Kukatpally'],
};

const RADIUS_OPTIONS = [5, 10, 15, 25, 40];

interface Step7Props {
  selectedCity: string;
  selectedZone: string;
  serviceRadiusKm: number;
  onSelectCity: (city: string) => void;
  onSelectZone: (zone: string) => void;
  onSelectRadius: (km: number) => void;
  onDetectLocation?: (lat: number, lng: number, address: string) => void;
}

export const Step7WorkLocation: React.FC<Step7Props> = ({
  selectedCity,
  selectedZone,
  serviceRadiusKm,
  onSelectCity,
  onSelectZone,
  onSelectRadius,
  onDetectLocation,
}) => {
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsAddress, setGpsAddress] = useState<string | null>(null);

  const zonesForCity = OPERATING_ZONES[selectedCity] || OPERATING_ZONES.Bengaluru;

  const handleDetectGps = async () => {
    try {
      setDetectingGps(true);
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setDetectingGps(false);
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = pos.coords;
      let addressStr = `${selectedCity} Area`;

      try {
        const reverse = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (reverse && reverse.length > 0) {
          const rev = reverse[0];
          addressStr = [rev.district || rev.subregion, rev.street, rev.city].filter(Boolean).join(', ') || selectedCity;
        }
      } catch (e) {}

      setGpsAddress(addressStr);
      onDetectLocation?.(latitude, longitude, addressStr);
    } catch (e) {
      console.warn('GPS detection failed:', e);
    } finally {
      setDetectingGps(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Operating City */}
      <View style={styles.sectionGroup}>
        <Text style={styles.sectionLabel}>Operating City</Text>
        <View style={styles.pillsRow}>
          {CITIES.map((city) => {
            const isSelected = selectedCity === city;
            return (
              <TouchableOpacity
                key={city}
                style={[styles.cityPill, isSelected ? styles.cityPillSelected : null]}
                onPress={() => onSelectCity(city)}
                activeOpacity={0.8}
              >
                <Text style={[styles.cityPillText, isSelected ? styles.cityPillTextSelected : null]}>
                  {city}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 2. Dispatch Operational Zone */}
      <View style={styles.sectionGroup}>
        <Text style={styles.sectionLabel}>Preferred Service Zone</Text>
        <View style={styles.zonesList}>
          {zonesForCity.map((zone) => {
            const isSelected = selectedZone === zone;
            return (
              <TouchableOpacity
                key={zone}
                style={[styles.zoneCard, isSelected ? styles.zoneCardSelected : null]}
                onPress={() => onSelectZone(zone)}
                activeOpacity={0.8}
              >
                <Text style={[styles.zoneText, isSelected ? styles.zoneTextSelected : null]}>
                  {zone}
                </Text>
                <View style={[styles.radio, isSelected ? styles.radioSelected : null]}>
                  {isSelected ? <Check size={14} color="#FFFFFF" /> : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. Service Radius (KM) */}
      <View style={styles.sectionGroup}>
        <Text style={styles.sectionLabel}>Maximum Travel Radius: {serviceRadiusKm} km</Text>
        <View style={styles.radiusRow}>
          {RADIUS_OPTIONS.map((km) => {
            const isSelected = serviceRadiusKm === km;
            return (
              <TouchableOpacity
                key={km}
                style={[styles.radiusPill, isSelected ? styles.radiusPillSelected : null]}
                onPress={() => onSelectRadius(km)}
                activeOpacity={0.8}
              >
                <Text style={[styles.radiusText, isSelected ? styles.radiusTextSelected : null]}>
                  {km} km
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* GPS Location Sync */}
      <TouchableOpacity
        style={styles.gpsSyncButton}
        onPress={handleDetectGps}
        activeOpacity={0.8}
        disabled={detectingGps}
      >
        {detectingGps ? (
          <ActivityIndicator size="small" color="#7C3AED" />
        ) : (
          <View style={styles.gpsRow}>
            <Navigation size={18} color="#7C3AED" />
            <Text style={styles.gpsSyncText}>
              {gpsAddress ? `Synced: ${gpsAddress}` : 'Use Current Device GPS'}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 22,
  },
  sectionGroup: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#0F172A',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  cityPillSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF8FF',
  },
  cityPillText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 14,
    color: '#475569',
  },
  cityPillTextSelected: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#7C3AED',
  },
  zonesList: {
    gap: 8,
  },
  zoneCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  zoneCardSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF8FF',
  },
  zoneText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 14,
    color: '#334155',
    flex: 1,
    paddingRight: 8,
  },
  zoneTextSelected: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#0F172A',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#7C3AED',
  },
  radiusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  radiusPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
  },
  radiusPillSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#7C3AED',
  },
  radiusText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#475569',
  },
  radiusTextSelected: {
    fontFamily: 'Lexend_600SemiBold',
    color: '#FFFFFF',
  },
  gpsSyncButton: {
    backgroundColor: '#F5F3FF',
    borderWidth: 1.5,
    borderColor: '#DDD6FE',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  gpsSyncText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: '#7C3AED',
  },
});
