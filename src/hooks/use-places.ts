import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { syncGeofences } from '@/lib/geofencing';
import { checkNotificationPermissions } from '@/lib/notifications';
import { addPlace as addPlaceToStorage, deletePlace, getPlaces } from '@/lib/storage';
import { DEFAULT_CATEGORY, DEFAULT_RADIUS, type Place } from '@/types/place';

type NewPlaceInput = {
  name: string;
  latitude: number;
  longitude: number;
  radius?: number;
  icon?: string;
  color?: string;
};

export type NotificationStatus =
  | 'ready'
  | 'missing-location'
  | 'missing-notifications'
  | 'missing-both'
  | 'sync-failed';

export type AddPlaceResult = {
  place: Place;
  notificationStatus: NotificationStatus;
};

export function usePlaces() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // loading は初回ロードのみ true（タブフォーカスごとの再読み込みで
  // スピナーが点滅しないよう、2回目以降は静かに更新する）
  const refresh = useCallback(async () => {
    setError(null);

    try {
      const nextPlaces = await getPlaces();
      setPlaces(nextPlaces);
    } catch (err) {
      setError(err instanceof Error ? err.message : '地点の読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  }, []);

  const addPlace = useCallback(async (input: NewPlaceInput): Promise<AddPlaceResult> => {
    setError(null);

    const place: Place = {
      id: Date.now().toString(),
      name: input.name.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      radius: input.radius ?? DEFAULT_RADIUS,
      icon: input.icon ?? DEFAULT_CATEGORY.icon,
      color: input.color ?? DEFAULT_CATEGORY.color,
    };

    try {
      const nextPlaces = await addPlaceToStorage(place);
      setPlaces(nextPlaces);
    } catch (err) {
      const message = err instanceof Error ? err.message : '地点の保存に失敗しました';
      setError(message);
      throw err;
    }

    // 保存後の権限確認・Geofence 同期は、保存失敗と混同しないよう分離する
    try {
      const notificationsGranted = await checkNotificationPermissions();
      const syncResult = await syncGeofences();
      const locationMissing = syncResult === 'missing-permissions';
      const notificationsMissing = !notificationsGranted;

      if (locationMissing && notificationsMissing) {
        return { place, notificationStatus: 'missing-both' };
      }
      if (locationMissing) {
        return { place, notificationStatus: 'missing-location' };
      }
      if (notificationsMissing) {
        return { place, notificationStatus: 'missing-notifications' };
      }
      return { place, notificationStatus: 'ready' };
    } catch (postSaveError) {
      console.warn('Failed to finalize notifications after adding place:', postSaveError);
      return { place, notificationStatus: 'sync-failed' };
    }
  }, []);

  const removePlace = useCallback(async (id: string) => {
    setError(null);

    try {
      const nextPlaces = await deletePlace(id);
      setPlaces(nextPlaces);

      try {
        await syncGeofences();
      } catch (syncError) {
        console.warn('Failed to sync geofences after deleting place:', syncError);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '地点の削除に失敗しました';
      setError(message);
      throw err;
    }
  }, []);

  // タブ切り替えのたびに再読み込みし、別タブでの追加・削除を反映する
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return {
    places,
    loading,
    error,
    refresh,
    addPlace,
    removePlace,
  };
}
