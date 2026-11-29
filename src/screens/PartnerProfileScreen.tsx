import React, { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, CircleHelp, LogOut, MapPin, Pencil, ShieldCheck, Wrench } from 'lucide-react-native';
import { usePartnerAuth } from '../context/AuthContext';
import { ServenticaTokens } from '../theme/colors';
import { EditProfileModal } from '../components/profile/EditProfileModal';
import { FALLBACK_PLATFORM_SERVICES } from '../services/onboarding.service';

export function PartnerProfileScreen() {
  const { profile, logout } = usePartnerAuth();
  const [editing, setEditing] = useState(false);
  const rawSkills = profile?.metadata?.skills ?? [];
  const base = profile?.metadata?.base_location;

  // Map skill IDs to readable service titles
  const skillNames = rawSkills.map((s: string) => {
    const match = FALLBACK_PLATFORM_SERVICES.find((f) => f.id === s);
    return match ? match.name : s;
  });

  const cityDisplay = base?.city || profile?.metadata?.city || 'Dehradun';
  const localityDisplay = base?.addressSnippet || 'Bakhtawarpur Grant';
  const radiusDisplay = base?.serviceRadiusKm || 15;

  const confirmLogout = () => Alert.alert('Log out?', 'You will stop receiving job requests on this device.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => void logout() },
  ]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Account, services and support</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.identityCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{profile?.full_name?.charAt(0).toUpperCase() || 'S'}</Text></View>
          <View style={styles.identityCopy}>
            <Text selectable style={styles.name}>{profile?.full_name || 'Serventica Partner'}</Text>
            <View style={styles.verifiedRow}>
              <ShieldCheck size={16} color={profile?.is_verified ? ServenticaTokens.colors.serviceGreen : ServenticaTokens.colors.warningAmber} />
              <Text style={styles.verifiedText}>{profile?.is_verified ? 'Verified partner' : 'Verification pending'}</Text>
            </View>
            {profile?.phone ? <Text selectable style={styles.phone}>{profile.phone}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => setEditing(true)} style={styles.editButton}>
            <Pencil size={19} color={ServenticaTokens.colors.purplePrimary} />
          </Pressable>
        </View>

        <Text accessibilityRole="header" style={styles.sectionTitle}>My services</Text>
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={styles.sectionCard}>
          <View style={styles.rowIcon}><Wrench size={20} color={ServenticaTokens.colors.purplePrimary} /></View>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>{skillNames.length ? `${skillNames.length} approved service${skillNames.length === 1 ? '' : 's'}` : 'No approved services listed'}</Text>
            <Text numberOfLines={2} style={styles.rowText}>{skillNames.length ? skillNames.join(' • ') : 'Tap to configure your approved services.'}</Text>
          </View>
          <ChevronRight size={20} color={ServenticaTokens.colors.textMuted} />
        </Pressable>

        <Text accessibilityRole="header" style={styles.sectionTitle}>Service area</Text>
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={styles.sectionCard}>
          <View style={styles.rowIcon}><MapPin size={20} color={ServenticaTokens.colors.purplePrimary} /></View>
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>{cityDisplay}</Text>
            <Text style={styles.rowText}>{localityDisplay} • {radiusDisplay} km preference</Text>
          </View>
          <ChevronRight size={20} color={ServenticaTokens.colors.textMuted} />
        </Pressable>

        <Text accessibilityRole="header" style={styles.sectionTitle}>Help & account</Text>
        <Pressable accessibilityRole="button" onPress={() => void Linking.openURL('tel:1800737836')} style={styles.menuRow}>
          <CircleHelp size={21} color={ServenticaTokens.colors.purplePrimary} />
          <View style={styles.rowCopy}><Text style={styles.rowTitle}>Help & support</Text><Text style={styles.rowText}>Jobs, payments, account or safety</Text></View>
          <ChevronRight size={20} color={ServenticaTokens.colors.textMuted} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={confirmLogout} style={styles.logout}>
          <LogOut size={20} color="#B91C1C" /><Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
      <EditProfileModal visible={editing} onClose={() => setEditing(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ServenticaTokens.colors.background },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, backgroundColor: ServenticaTokens.colors.surface },
  title: { fontFamily: 'Lexend_800ExtraBold', fontSize: 26, color: ServenticaTokens.colors.textPrimary },
  subtitle: { marginTop: 3, fontFamily: 'Lexend_400Regular', fontSize: 13, color: ServenticaTokens.colors.textSecondary },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  identityCard: { padding: 16, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  avatar: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purplePrimary },
  avatarText: { fontFamily: 'Lexend_800ExtraBold', fontSize: 25, color: '#FFFFFF' },
  identityCopy: { flex: 1, gap: 4 }, name: { fontFamily: 'Lexend_800ExtraBold', fontSize: 18, color: ServenticaTokens.colors.textPrimary },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, verifiedText: { fontFamily: 'Lexend_600SemiBold', fontSize: 12, color: ServenticaTokens.colors.textSecondary }, phone: { fontFamily: 'Lexend_400Regular', fontSize: 12, color: ServenticaTokens.colors.textSecondary },
  editButton: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purpleSubtle },
  sectionTitle: { marginTop: 4, fontFamily: 'Lexend_700Bold', fontSize: 17, color: ServenticaTokens.colors.textPrimary },
  sectionCard: { minHeight: 88, padding: 15, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  rowIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: ServenticaTokens.colors.purpleSubtle },
  rowCopy: { flex: 1, gap: 3 }, rowTitle: { fontFamily: 'Lexend_700Bold', fontSize: 14, color: ServenticaTokens.colors.textPrimary }, rowText: { fontFamily: 'Lexend_400Regular', fontSize: 12, lineHeight: 17, color: ServenticaTokens.colors.textSecondary },
  menuRow: { minHeight: 72, paddingHorizontal: 16, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: ServenticaTokens.colors.surface, borderWidth: 1, borderColor: ServenticaTokens.colors.borderSubtle },
  logout: { minHeight: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: ServenticaTokens.colors.offlineRedSubtle }, logoutText: { fontFamily: 'Lexend_700Bold', fontSize: 14, color: '#B91C1C' },
});
