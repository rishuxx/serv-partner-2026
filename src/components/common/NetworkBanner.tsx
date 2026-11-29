import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';

interface NetworkBannerProps {
  isOffline?: boolean;
}

export const NetworkBanner: React.FC<NetworkBannerProps> = ({ isOffline = false }) => {
  if (!isOffline) return null;

  return (
    <View style={styles.banner}>
      <WifiOff size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
      <Text style={styles.text}>No internet connection. Attempting to reconnect...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: ServenticaTokens.colors.offlineRed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  text: {
    fontFamily: 'Lexend_500Medium',
    fontSize: 12,
    color: '#FFFFFF',
  },
});
