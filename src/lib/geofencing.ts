import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { showArrivalNotification } from '@/lib/notifications';
import { getPlaces } from '@/lib/storage';
import type { Place } from '@/types/place';

export const GEOFENCE_TASK_NAME = 'KOKOCHIKA_GEOFENCE';

// 現在「中にいる」リージョンの ID 一覧。iOS は Geofence 登録時や
// アプリ起動時に初期状態(Inside)を Enter イベントとして報告するため、
// このセットで重複通知を抑制する。
const INSIDE_REGIONS_KEY = '@kokochika/inside-regions';

type GeofenceTaskData = {
  eventType: Location.GeofencingEventType;
  region: Location.LocationRegion;
};

async function getInsideRegionIds(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(INSIDE_REGIONS_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveInsideRegionIds(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(INSIDE_REGIONS_KEY, JSON.stringify(ids));
}

const EARTH_RADIUS_M = 6371000;

export function distanceInMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

TaskManager.defineTask(GEOFENCE_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('Geofence task error:', error.message);
    return;
  }

  const { eventType, region } = data as GeofenceTaskData;
  const regionId = region.identifier;
  if (!regionId) {
    return;
  }

  const insideIds = await getInsideRegionIds();

  if (eventType === Location.GeofencingEventType.Exit) {
    if (insideIds.includes(regionId)) {
      await saveInsideRegionIds(insideIds.filter((id) => id !== regionId));
    }
    return;
  }

  if (eventType !== Location.GeofencingEventType.Enter) {
    return;
  }

  // 既に中にいる場合は初期状態レポートか重複イベントなので通知しない
  if (insideIds.includes(regionId)) {
    return;
  }

  await saveInsideRegionIds([...insideIds, regionId]);

  const places = await getPlaces();
  const place = places.find((item) => item.id === regionId);

  await showArrivalNotification(place?.name ?? '登録地点', place?.icon);
});

export async function checkLocationPermissions(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  const foreground = await Location.getForegroundPermissionsAsync();
  const background = await Location.getBackgroundPermissionsAsync();
  return {
    foreground: foreground.status === 'granted',
    background: background.status === 'granted',
  };
}

export async function requestLocationPermissions(): Promise<{
  foreground: boolean;
  background: boolean;
  canAskAgain: boolean;
}> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') {
    return { foreground: false, background: false, canAskAgain: foreground.canAskAgain };
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  return {
    foreground: true,
    background: background.status === 'granted',
    canAskAgain: background.canAskAgain,
  };
}

// inside セットから削除済み地点の ID を取り除く
async function pruneInsideRegions(places: Place[]): Promise<void> {
  const existing = await getInsideRegionIds();
  const validIds = new Set(places.map((place) => place.id));
  await saveInsideRegionIds(existing.filter((id) => validIds.has(id)));
}

// 現在位置が含まれるリージョンを事前に inside 扱いにしておくことで、
// 登録直後・起動直後の初期状態(Inside)レポートによる誤通知を防ぐ。
async function markCurrentlyInsideRegions(places: Place[]): Promise<void> {
  try {
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const insideIds = places
      .filter(
        (place) =>
          distanceInMeters(
            current.coords.latitude,
            current.coords.longitude,
            place.latitude,
            place.longitude,
          ) <= place.radius,
      )
      .map((place) => place.id);

    await saveInsideRegionIds(insideIds);
  } catch {
    // 現在位置が取れない場合は既存の inside セットを維持する
    await pruneInsideRegions(places);
  }
}

export async function syncGeofences(
  trigger: 'startup' | 'user-action' = 'user-action',
): Promise<'synced' | 'missing-permissions'> {
  const { foreground, background } = await checkLocationPermissions();
  if (!foreground || !background) {
    return 'missing-permissions';
  }

  const places = await getPlaces();
  const hasStarted = await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME);

  if (places.length === 0) {
    if (hasStarted) {
      await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
    }
    await saveInsideRegionIds([]);
    return 'synced';
  }

  // iOS はアプリ終了中も Geofence イベントで再起動されるため inside セットが
  // 正確に保たれる。起動時に位置から再計算すると、イベント起動時のタスク処理と
  // 競合して本来の通知を取り逃す恐れがあるため、起動時は掃除のみ行う。
  // Android は終了中のイベントを受け取れずセットが陳腐化するため再計算する。
  if (trigger === 'startup' && Platform.OS === 'ios') {
    await pruneInsideRegions(places);
  } else {
    await markCurrentlyInsideRegions(places);
  }

  const regions: Location.LocationRegion[] = places.map((place) => ({
    identifier: place.id,
    latitude: place.latitude,
    longitude: place.longitude,
    radius: place.radius,
    notifyOnEnter: true,
    // Exit イベントは通知しないが、inside セットの解除に使うため受け取る
    notifyOnExit: true,
  }));

  await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, regions);
  return 'synced';
}
