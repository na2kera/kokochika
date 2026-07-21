export type Place = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
};

export const DEFAULT_RADIUS = 200;
export const MAX_PLACES = 20;
