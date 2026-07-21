export type Place = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  icon: string;
  color: string;
};

export type PlaceCategory = {
  id: string;
  icon: string;
  label: string;
  color: string;
  placeholder: string;
};

/** WCAG 相対輝度。黒・白のうちコントラストが高い方の文字色を返す */
export function getContrastingTextColor(hexColor: string): '#000000' | '#ffffff' {
  const hex = hexColor.replace('#', '');
  if (hex.length !== 6) {
    return '#ffffff';
  }

  const r = Number.parseInt(hex.slice(0, 2), 16) / 255;
  const g = Number.parseInt(hex.slice(2, 4), 16) / 255;
  const b = Number.parseInt(hex.slice(4, 6), 16) / 255;

  const toLinear = (channel: number) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithBlack = (luminance + 0.05) / 0.05;

  return contrastWithWhite >= contrastWithBlack ? '#ffffff' : '#000000';
}

export const PLACE_CATEGORIES: PlaceCategory[] = [
  { id: 'home', icon: '🏠', label: '家', color: '#5B8DEF', placeholder: '例: 自宅' },
  { id: 'work', icon: '🏢', label: '職場', color: '#6B7280', placeholder: '例: オフィス' },
  { id: 'station', icon: '🚉', label: '駅', color: '#F59E0B', placeholder: '例: 東京駅' },
  { id: 'shopping', icon: '🛒', label: '買い物', color: '#10B981', placeholder: '例: スーパー' },
  { id: 'food', icon: '🍜', label: 'ごはん', color: '#EF4444', placeholder: '例: お気に入りの店' },
  { id: 'cafe', icon: '☕', label: 'カフェ', color: '#A16207', placeholder: '例: いつものカフェ' },
  { id: 'gym', icon: '💪', label: 'ジム', color: '#8B5CF6', placeholder: '例: ジム' },
  { id: 'favorite', icon: '⭐', label: 'お気に入り', color: '#EC4899', placeholder: '例: 特別な場所' },
];

export const RADIUS_PRESETS = [100, 200, 300, 500, 1000] as const;

export const DEFAULT_RADIUS = 200;
export const DEFAULT_CATEGORY = PLACE_CATEGORIES[7];
export const MAX_PLACES = 20;

export function normalizePlace(raw: Partial<Place> & Pick<Place, 'id' | 'name' | 'latitude' | 'longitude' | 'radius'>): Place {
  return {
    id: raw.id,
    name: raw.name,
    latitude: raw.latitude,
    longitude: raw.longitude,
    radius: raw.radius,
    icon: raw.icon ?? DEFAULT_CATEGORY.icon,
    color: raw.color ?? DEFAULT_CATEGORY.color,
  };
}
