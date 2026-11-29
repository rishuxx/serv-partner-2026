import { requireOptionalNativeModule } from 'expo';
import type { AudioPlayer } from 'expo-audio';
import { Vibration, Platform } from 'react-native';

export interface IAlertService {
  playOfferChime(): void;
  triggerHeavyImpact(): void;
  triggerSuccessNotification(): void;
  triggerWarningNotification(): void;
}

class AlertService implements IAlertService {
  private offerPlayer: AudioPlayer | undefined;

  playOfferChime(): void {
    if (Platform.OS === 'web' || requireOptionalNativeModule('ExpoAudio')) {
      try {
        if (!this.offerPlayer) {
          const { createAudioPlayer } = require('expo-audio') as typeof import('expo-audio');
          this.offerPlayer = createAudioPlayer(require('../../assets/dispatch-chime.wav'));
          this.offerPlayer.play();
        } else {
          const player = this.offerPlayer;
          void player.seekTo(0).then(() => player.play()).catch((error) => {
            console.warn('[Dispatch] Offer chime failed:', error);
          });
        }
      } catch (error) {
        console.warn('[Dispatch] Offer chime failed:', error);
      }
    }

    try {
      // Vibrate pattern for urgent incoming wave: [wait 0ms, vibrate 400ms, wait 100ms, vibrate 400ms]
      if (Platform.OS === 'android') {
        Vibration.vibrate([0, 400, 150, 400]);
      } else {
        Vibration.vibrate();
      }
    } catch (e) {}
  }

  triggerHeavyImpact(): void {
    try {
      Vibration.vibrate(400);
    } catch (e) {}
  }

  triggerSuccessNotification(): void {
    try {
      Vibration.vibrate([0, 100, 50, 100]);
    } catch (e) {}
  }

  triggerWarningNotification(): void {
    try {
      Vibration.vibrate(300);
    } catch (e) {}
  }
}

export const alertService: IAlertService = new AlertService();
