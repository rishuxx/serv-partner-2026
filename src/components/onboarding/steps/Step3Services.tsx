import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Check, Sparkles } from 'lucide-react-native';
import { PlatformService } from '../../../services/onboarding.service';

interface Step3Props {
  services: PlatformService[];
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  isLoading?: boolean;
}

export const Step3Services: React.FC<Step3Props> = ({
  services,
  selectedServiceIds,
  onToggleService,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7C3AED" />
        <Text style={styles.loadingText}>Loading available service categories...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.servicesGrid}>
        {services.map((item) => {
          const isSelected = selectedServiceIds.includes(item.id);

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.serviceCard,
                isSelected ? styles.serviceCardSelected : null,
              ]}
              onPress={() => onToggleService(item.id)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.badgeCategory}>
                  <Text style={styles.categoryText}>{item.categoryName}</Text>
                </View>

                <View
                  style={[
                    styles.checkboxCircle,
                    isSelected ? styles.checkboxCircleSelected : null,
                  ]}
                >
                  {isSelected ? <Check size={14} color="#FFFFFF" /> : null}
                </View>
              </View>

              <Text style={styles.serviceName}>{item.name}</Text>
              <Text style={styles.basePrice}>Base: ₹{item.basePrice}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 14,
    color: '#64748B',
  },
  servicesGrid: {
    gap: 12,
  },
  serviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  serviceCardSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF8FF',
    borderWidth: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeCategory: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  categoryText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: '#475569',
  },
  checkboxCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxCircleSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#7C3AED',
  },
  serviceName: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 16,
    color: '#0F172A',
    lineHeight: 22,
  },
  basePrice: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 13,
    color: '#059669',
  },
});
