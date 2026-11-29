import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { LucideIcon, Inbox } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';

interface EmptyStateCardProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  onActionPress?: () => void;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  icon: Icon = Inbox,
  title,
  description,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <Icon size={26} color={ServenticaTokens.colors.brandGold} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: ServenticaTokens.colors.surface,
    borderRadius: ServenticaTokens.radii.lg,
    padding: ServenticaTokens.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: ServenticaTokens.colors.surfaceBorder,
    marginVertical: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: ServenticaTokens.colors.brandGoldSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 73, 0.3)',
  },
  title: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: ServenticaTokens.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  description: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: ServenticaTokens.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
});
