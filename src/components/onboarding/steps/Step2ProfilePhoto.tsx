import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, Alert } from 'react-native';
import { Camera, Image as ImageIcon, User, RefreshCw } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';

interface Step2Props {
  avatarUri?: string;
  onAvatarSelected: (uri: string) => void;
}

export const Step2ProfilePhoto: React.FC<Step2Props> = ({ avatarUri, onAvatarSelected }) => {
  const [loadingAction, setLoadingAction] = useState(false);

  const handleTakePhoto = async () => {
    try {
      setLoadingAction(true);
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera Permission Required', 'Please enable camera access to take your profile photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onAvatarSelected(result.assets[0].uri);
      }
    } catch (e: any) {
      Alert.alert('Camera Error', e.message || 'Unable to open camera');
    } finally {
      setLoadingAction(false);
    }
  };

  const handlePickGallery = async () => {
    try {
      setLoadingAction(true);
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Gallery Permission Required', 'Please enable media library access to choose your profile photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onAvatarSelected(result.assets[0].uri);
      }
    } catch (e: any) {
      Alert.alert('Gallery Error', e.message || 'Unable to select image');
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Circular Avatar Preview */}
      <View style={styles.avatarWrapper}>
        <View style={styles.avatarCircle}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <User size={56} color="#94A3B8" />
            </View>
          )}
        </View>

        {avatarUri ? (
          <TouchableOpacity
            style={styles.replaceBadge}
            onPress={handlePickGallery}
            activeOpacity={0.8}
          >
            <RefreshCw size={14} color="#FFFFFF" />
            <Text style={styles.replaceText}>Change</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonGroup}>
        <TouchableOpacity
          style={styles.actionBtnPrimary}
          onPress={handleTakePhoto}
          activeOpacity={0.85}
          disabled={loadingAction}
        >
          <Camera size={20} color="#7C3AED" />
          <Text style={styles.actionBtnPrimaryText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtnSecondary}
          onPress={handlePickGallery}
          activeOpacity={0.85}
          disabled={loadingAction}
        >
          <ImageIcon size={20} color="#475569" />
          <Text style={styles.actionBtnSecondaryText}>Choose From Gallery</Text>
        </TouchableOpacity>
      </View>

      {/* Helpful Guidelines */}
      <View style={styles.guidelinesBox}>
        <Text style={styles.guidelineHeading}>Photo Tips:</Text>
        <Text style={styles.guidelineItem}>• Look straight into the camera in good lighting</Text>
        <Text style={styles.guidelineItem}>• Remove sunglasses, hats, or masks</Text>
        <Text style={styles.guidelineItem}>• A clear face photo builds trust with customers</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 24,
  },
  avatarWrapper: {
    alignItems: 'center',
    marginTop: 8,
  },
  avatarCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  replaceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    marginTop: -16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  replaceText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  buttonGroup: {
    width: '100%',
    gap: 12,
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F5F3FF',
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    borderRadius: 14,
    height: 52,
  },
  actionBtnPrimaryText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#7C3AED',
  },
  actionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    height: 52,
  },
  actionBtnSecondaryText: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 15,
    color: '#334155',
  },
  guidelinesBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 6,
  },
  guidelineHeading: {
    fontFamily: 'Lexend_600SemiBold',
    fontSize: 13,
    color: '#334155',
    marginBottom: 2,
  },
  guidelineItem: {
    fontFamily: 'Lexend_400Regular',
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
});
