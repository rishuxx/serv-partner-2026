import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BriefcaseBusiness, CircleDollarSign, House, UserRound } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';

export type PartnerTabKey = 'RADAR' | 'TASKS' | 'EARNINGS' | 'ACCOUNT';

interface PartnerBottomTabsProps {
  currentTab: PartnerTabKey;
  onSelectTab: (tab: PartnerTabKey) => void;
}

const tabs = [
  { key: 'RADAR', label: 'Home', icon: House },
  { key: 'TASKS', label: 'Jobs', icon: BriefcaseBusiness },
  { key: 'EARNINGS', label: 'Earnings', icon: CircleDollarSign },
  { key: 'ACCOUNT', label: 'Profile', icon: UserRound },
] as const;

export function PartnerBottomTabs({ currentTab, onSelectTab }: PartnerBottomTabsProps) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {tabs.map(({ key, label, icon: Icon }) => {
        const selected = currentTab === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            hitSlop={4}
            onPress={() => onSelectTab(key)}
            style={({ pressed }) => [styles.tab, selected && styles.selectedTab, pressed && styles.pressed]}
          >
            <Icon
              size={23}
              strokeWidth={selected ? 2.6 : 2}
              color={selected ? ServenticaTokens.colors.purplePrimary : ServenticaTokens.colors.textSecondary}
            />
            <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 68,
    paddingHorizontal: ServenticaTokens.spacing.sm,
    paddingTop: ServenticaTokens.spacing.xs,
    paddingBottom: ServenticaTokens.spacing.sm,
    backgroundColor: ServenticaTokens.colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ServenticaTokens.colors.borderSubtle,
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    minHeight: 56,
    borderRadius: ServenticaTokens.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  selectedTab: { backgroundColor: ServenticaTokens.colors.purpleSubtle },
  pressed: { opacity: 0.65 },
  label: {
    color: ServenticaTokens.colors.textSecondary,
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
  },
  selectedLabel: { color: ServenticaTokens.colors.purplePrimary },
});
