import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { MapPinOff } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';

interface PermissionCardProps {
  title?: string;
  description?: string;
  onGrantPress?: () => void;
}

export const PermissionCard: React.FC<PermissionCardProps> = ({
  title = 'Location Permission Required',
  description = 'Live location access is required to receive nearby instant service offers and navigate during active jobs.',
  onGrantPress,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <MapPinOff size={24} color={ServenticaTokens.colors.warningAmber} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {onGrantPress && (
        <TouchableOpacity style={styles.button} onPress={onGrantPress} activeOpacity={0.85}>
          <Text style={styles.buttonText}>Enable Location</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: ServenticaTokens.colors.surface,
    borderRadius: ServenticaTokens.radii.lg,
    padding: ServenticaTokens.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    alignItems: 'center',
    marginVertical: 10,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: ServenticaTokens.colors.warningSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 14,
    color: ServenticaTokens.colors.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  description: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 12,
    color: ServenticaTokens.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 12,
  },
  button: {
    backgroundColor: ServenticaTokens.colors.brandGold,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: ServenticaTokens.radii.sm,
  },
  buttonText: {
    fontFamily: 'Lexend_700Bold',
    fontSize: 13,
    color: ServenticaTokens.colors.textInverse,
  },
});
