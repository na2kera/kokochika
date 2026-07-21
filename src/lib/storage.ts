import AsyncStorage from '@react-native-async-storage/async-storage';

import { MAX_PLACES, type Place } from '@/types/place';

const STORAGE_KEY = '@kokochika/places';

export async function getPlaces(): Promise<Place[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as Place[];
    return Array.isArray(parsed) ? parsed : [];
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
