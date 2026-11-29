/**
 * SERVENTICA PARTNER DESIGN SYSTEM TOKENS
 * Royal Purple Gradient Theme with Warm Gold & Emerald Accents
 */

export const ServenticaTokens = {
  colors: {
    // Royal Purple Brand Core
    purpleDeep: '#2E1065',       // Deep Royal Obsidian Purple
    purpleDark: '#3B0764',       // Dark Aubergine
    purpleMid: '#4C1D95',        // Midnight Violet
    purplePrimary: '#6D28D9',    // Rich Purple Primary
    purpleLight: '#7C3AED',      // Bright Radiant Violet
    purpleVibrant: '#8B5CF6',    // Electric Lavender
    purpleSubtle: '#F5F3FF',     // Soft Lavender Mist
    purpleBorder: '#DDD6FE',     // Lavender Border
    purpleGlow: 'rgba(109, 40, 217, 0.25)',

    // Neutral Surfaces
    background: '#FAF8FF',       // Clean Soft Pearl Lavender Tint
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#F8FAFC',
    surfaceBorder: '#E2E8F0',
    borderFocused: '#7C3AED',

    // Serventica Signature Brand Accents
    brandGold: '#F59E0B',
    brandGoldPrimary: '#D97706',
    brandGoldSubtle: '#FEF3C7',
    brandGoldText: '#92400E',

    // Operational Status
    serviceGreen: '#10B981',     // Emerald Active Duty
    serviceGreenSubtle: '#DCFCE7',
    serviceGreenGlow: 'rgba(16, 185, 129, 0.3)',
    brandNavy: '#2E1065',
    brandNavySubtle: '#F5F3FF',
    brandNavyText: '#1E1B4B',
    offlineRed: '#EF4444',
    offlineRedSubtle: '#FEE2E2',
    offlineGlow: 'rgba(239, 68, 68, 0.15)',
    warningAmber: '#F59E0B',
    warningSubtle: '#FEF3C7',
    infoBlue: '#3B82F6',
    infoBlueSubtle: '#EFF6FF',

    // Text Hierarchy
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    textInverse: '#FFFFFF',
    textGold: '#92400E',
    textPurple: '#5B21B6',

    // Card Borders & Badges
    borderSubtle: '#E2E8F0',
    borderProminent: '#CBD5E1',
    borderGold: '#FDE68A',
    cardBorder: '#E2E8F0',
    badgeBg: '#F5F3FF',
    badgeBorder: '#DDD6FE',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  radii: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    pill: 9999,
  },
} as const;

// Compatibility mapping
export const PartnerColors = {
  background: ServenticaTokens.colors.background,
  surface: ServenticaTokens.colors.surface,
  surfaceElevated: ServenticaTokens.colors.surfaceElevated,
  surfaceBorder: ServenticaTokens.colors.surfaceBorder,

  // Status indicators
  online: ServenticaTokens.colors.serviceGreen,
  onlineGlow: ServenticaTokens.colors.serviceGreenGlow,
  offline: ServenticaTokens.colors.offlineRed,
  offlineGlow: ServenticaTokens.colors.offlineGlow,
  paused: ServenticaTokens.colors.warningAmber,

  // Brand & Action
  primary: ServenticaTokens.colors.purplePrimary,
  primaryLight: ServenticaTokens.colors.purpleLight,
  accent: ServenticaTokens.colors.purpleDeep,
  serviceGreen: ServenticaTokens.colors.serviceGreen,
  warning: ServenticaTokens.colors.warningAmber,

  // Text
  textPrimary: ServenticaTokens.colors.textPrimary,
  textSecondary: ServenticaTokens.colors.textSecondary,
  textMuted: ServenticaTokens.colors.textMuted,
  textInverse: ServenticaTokens.colors.textInverse,

  // Card Borders & Badges
  cardBorder: ServenticaTokens.colors.cardBorder,
  badgeBg: ServenticaTokens.colors.badgeBg,
  badgeBorder: ServenticaTokens.colors.badgeBorder,
};
