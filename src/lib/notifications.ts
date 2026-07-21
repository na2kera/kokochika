import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const ANDROID_CHANNEL_ID = 'kokochika-arrival';

export function setupNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: '接近通知',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

export async function checkNotificationPermissions(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

export async function requestNotificationPermissions(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
}> {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') {
    return { granted: true, canAskAgain: true };
  }

  const result = await Notifications.requestPermissionsAsync();
  return { granted: result.status === 'granted', canAskAgain: result.canAskAgain };
}

export async function showArrivalNotification(placeName: string, icon?: string): Promise<void> {
  const emoji = icon ?? '⭐';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${emoji} ${placeName} にとうちゃく！`,
      body: '登録した場所の近くにいます',
      sound: true,
    },
    // channelId は content ではなく trigger 側に指定する仕様
    // (Android の即時発火は ChannelAwareTriggerInput)
    trigger: Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : null,
  });
}
