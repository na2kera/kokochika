import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Alert, AppState, Linking } from 'react-native';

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

type PermissionsContextValue = PermissionState & {
  allGranted: boolean;
  checkPermissions: () => Promise<void>;
  requestPermissions: () => Promise<void>;
};

const PermissionsContext = createContext<PermissionsContextValue | null>(null);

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

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PermissionState>({
    loading: true,
    foregroundLocation: false,
    backgroundLocation: false,
    notifications: false,
  });
  // 許可ダイアログ中の AppState 再取得が、リクエスト結果を古い値で上書きしないようにする
  const isRequestingRef = useRef(false);
  const checkGenerationRef = useRef(0);

  const checkPermissions = useCallback(async () => {
    if (isRequestingRef.current) {
      return;
    }

    const generation = ++checkGenerationRef.current;
    const next = await loadPermissionState();

    if (isRequestingRef.current || generation !== checkGenerationRef.current) {
      return;
    }

    setState(next);
  }, []);

  const requestPermissions = useCallback(async () => {
    if (isRequestingRef.current) {
      return;
    }

    isRequestingRef.current = true;
    const requestGeneration = ++checkGenerationRef.current;
    setState((current) => ({ ...current, loading: true }));

    try {
      const location = await requestLocationPermissions();
      const notifications = await requestNotificationPermissions();

      if (requestGeneration !== checkGenerationRef.current) {
        return;
      }

      setState({
        loading: false,
        foregroundLocation: location.foreground,
        backgroundLocation: location.background,
        notifications: notifications.granted,
      });

      if (location.foreground && location.background) {
        try {
          await syncGeofences();
        } catch (error) {
          console.warn('Failed to sync geofences after granting permissions:', error);
        }
      }

      const allGranted =
        location.foreground && location.background && notifications.granted;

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
    } catch (error) {
      console.warn('Failed to request permissions:', error);
      if (requestGeneration !== checkGenerationRef.current) {
        return;
      }

      try {
        setState(await loadPermissionState());
      } catch {
        setState((current) => ({ ...current, loading: false }));
      }
    } finally {
      if (requestGeneration === checkGenerationRef.current) {
        isRequestingRef.current = false;
      }
    }
  }, []);

  useEffect(() => {
    void checkPermissions();
  }, [checkPermissions]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkPermissions();
      }
    });

    return () => subscription.remove();
  }, [checkPermissions]);

  const allGranted =
    state.foregroundLocation && state.backgroundLocation && state.notifications;

  const value = useMemo(
    () => ({
      ...state,
      allGranted,
      checkPermissions,
      requestPermissions,
    }),
    [allGranted, checkPermissions, requestPermissions, state],
  );

  return (
    <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>
  );
}

export function usePermissions(): PermissionsContextValue {
  const value = useContext(PermissionsContext);
  if (!value) {
    throw new Error('usePermissions must be used within PermissionsProvider');
  }
  return value;
}
