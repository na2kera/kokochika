import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';

import {
  checkLocationPermissions,
  requestLocationPermissions,
  syncGeofences,
} from '@/lib/geofencing';
import {
  checkNotificationPermissions,
  requestNotificationPermissions,
} from '@/lib/notifications';

type PermissionState = {
  loading: boolean;
  foregroundLocation: boolean;
  backgroundLocation: boolean;
  notifications: boolean;
};

async function loadPermissionState(): Promise<PermissionState> {
  const location = await checkLocationPermissions();
  const notifications = await checkNotificationPermissions();

  return {
    loading: false,
    foregroundLocation: location.foreground,
    backgroundLocation: location.background,
    notifications,
  };
}

export function usePermissions() {
  const [state, setState] = useState<PermissionState>({
    loading: true,
    foregroundLocation: false,
    backgroundLocation: false,
    notifications: false,
  });

  // マウント時は既存の許可状態を確認するだけで、プロンプトは出さない。
  // リクエストはユーザーがバナーをタップしたときに行う。
  const checkPermissions = useCallback(async () => {
    setState(await loadPermissionState());
  }, []);

  const requestPermissions = useCallback(async () => {
    setState((current) => ({ ...current, loading: true }));

    const location = await requestLocationPermissions();
    const notifications = await requestNotificationPermissions();

    setState({
      loading: false,
      foregroundLocation: location.foreground,
      backgroundLocation: location.background,
      notifications: notifications.granted,
    });

    // 権限が後から許可された場合、登録済み地点の Geofence を反映する
    if (location.foreground && location.background) {
      try {
        await syncGeofences();
      } catch (error) {
        console.warn('Failed to sync geofences after granting permissions:', error);
      }
    }

    const allGranted =
      location.foreground && location.background && notifications.granted;

    // OS が再プロンプトを出せない（過去に拒否済み）場合は設定アプリへ誘導する
    if (!allGranted && (!location.canAskAgain || !notifications.canAskAgain)) {
      Alert.alert(
        '権限の変更が必要です',
        '不足している権限（位置情報「常に許可」・通知）は設定アプリから有効にしてください。',
        [
          { text: 'キャンセル', style: 'cancel' },
          { text: '設定を開く', onPress: () => Linking.openSettings() },
        ],
      );
    }
  }, []);

  useEffect(() => {
    let active = true;

    loadPermissionState().then((next) => {
      if (active) {
        setState(next);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const allGranted =
    state.foregroundLocation && state.backgroundLocation && state.notifications;

  return {
    ...state,
    allGranted,
    checkPermissions,
    requestPermissions,
  };
}
