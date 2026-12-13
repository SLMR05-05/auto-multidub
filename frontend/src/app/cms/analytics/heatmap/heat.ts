import { haversineMeters } from '@/lib/geo';

export const DISTRICT_4 = { lat: 10.764, lng: 106.703 };
export const RADIUS = 5000;

export interface Spot {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  count: number;
}

export function nearby(spots: Spot[], center: typeof DISTRICT_4) {
  return spots.map(spot => ({
    ...spot, distance: haversineMeters(center.lat, center.lng, spot.latitude, spot.longitude),
  })).filter(spot => spot.distance <= RADIUS).sort((a, b) => b.count - a.count || a.distance - b.distance);
}

// Fixed scale so adding a listen always intensifies the same point, even if it ranks first.
export function heat(count: number) {
  const level = Math.log2(1 + count);
  const hue = Math.max(0, 80 / (1 + .8 * level ** 2) - 2);
  const color = `hsl(${hue} 96% ${46 + 10 / level}%)`;
  return { color, diameter: Math.round(46 + 34 * level ** .8) };
}
