import AsyncStorage from '@react-native-async-storage/async-storage';

import { MAX_PLACES, normalizePlace, type Place } from '@/types/place';

const STORAGE_KEY = '@kokochika/places';
export const ONBOARDED_KEY = '@kokochika/onboarded';

export async function getPlaces(): Promise<Place[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as Partial<Place>[];
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (item): item is Partial<Place> & Pick<Place, 'id' | 'name' | 'latitude' | 'longitude' | 'radius'> =>
          typeof item?.id === 'string' &&
          typeof item?.name === 'string' &&
          typeof item?.latitude === 'number' &&
          typeof item?.longitude === 'number' &&
          typeof item?.radius === 'number',
      )
      .map(normalizePlace);
  } catch {
    return [];
  }
}

export async function savePlaces(places: Place[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(places));
}

export async function addPlace(place: Place): Promise<Place[]> {
  const places = await getPlaces();
  if (places.length >= MAX_PLACES) {
    throw new Error(`地点は最大${MAX_PLACES}件まで登録できます`);
  }

  const next = [...places, place];
  await savePlaces(next);
  return next;
}

export async function deletePlace(id: string): Promise<Place[]> {
  const places = await getPlaces();
  const next = places.filter((place) => place.id !== id);
  await savePlaces(next);
  return next;
}

export async function getOnboarded(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ONBOARDED_KEY);
  return value === 'true';
}

export async function setOnboarded(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDED_KEY, 'true');
}
