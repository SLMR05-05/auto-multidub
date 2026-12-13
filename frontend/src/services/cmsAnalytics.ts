import { ApiError } from './api';
import { listCmsPlaybackLogs } from './cmsPlayback';
import { listCmsPois } from './cmsPois';
import { getCmsTour } from './cmsTours';
import { requestCms } from './cms';

interface Dashboard {
  from: string;
  to: string;
  sessions: number;
  totalListens: number;
  validListens: number;
  qrScans: number;
  totalDevices: number;
  triggerDistribution?: Record<string, number>;
  languageDistribution?: Record<string, number>;
  platformDistribution?: Record<string, number>;
  osDistribution?: Record<string, number>;
}
interface TopPoi {
  poiId: number;
  poiName: string;
  validListens: number;
  avgListenedSeconds: number;
  completionRate: number;
}
interface ListenSpot {
  poiId: number;
  poiName: string;
  latitude: number;
  longitude: number;
  listens: number;
}
interface Heatmap {
  minDevices: number;
  cells: { latitude: number; longitude: number; deviceCount: number; pointCount: number }[];
}
interface Transition {
  fromPoiId: number;
  fromPoiName: string;
  toPoiId: number;
  toPoiName: string;
  count: number;
}

export function getDashboard(signal: AbortSignal, params?: { languageCode?: string; triggerType?: string; tourId?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.languageCode) query.set('languageCode', params.languageCode);
  if (params?.triggerType) query.set('triggerType', params.triggerType);
  if (params?.tourId) query.set('tourId', String(params.tourId));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return Promise.all([
    requestCms<Dashboard>('/analytics/dashboard', { signal }),
    requestCms<{ items: TopPoi[] }>(`/analytics/top-pois${qs ? `?${qs}` : ''}`, { signal }),
  ]);
}

type HeatFilters = { hourFrom?: number; hourTo?: number; dayOfWeek?: number; tourId?: number };

let retryListenEndpointAt = 0;

export async function getHeatmap(from: string, to: string, params: HeatFilters, gps: boolean, signal: AbortSignal) {
  const range = new URLSearchParams({ from, to });
  if (params.hourFrom !== undefined) range.set('hourFrom', String(params.hourFrom));
  if (params.hourTo !== undefined) range.set('hourTo', String(params.hourTo));
  if (params.dayOfWeek !== undefined) range.set('dayOfWeek', String(params.dayOfWeek));
  if (params.tourId !== undefined) range.set('tourId', String(params.tourId));
  if (gps) {
    const data = await requestCms<Heatmap>(`/analytics/heatmap?${range}`, { signal });
    return {
      minDevices: data.minDevices,
      spots: data.cells.map(cell => ({
        id: cell.latitude + ',' + cell.longitude, name: 'Ô GPS', count: cell.deviceCount,
        latitude: cell.latitude, longitude: cell.longitude,
      })),
    };
  }
  let points: ListenSpot[];
  if (Date.now() < retryListenEndpointAt) {
    points = await legacyListens(from, to, params, signal);
  } else {
    try {
      points = await requestCms<ListenSpot[]>(`/analytics/listen-heatmap?${range}`, { signal });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error;
      retryListenEndpointAt = Date.now() + 60000;
      points = await legacyListens(from, to, params, signal);
    }
  }
  return {
    minDevices: 0,
    spots: points.map(p => ({
      id: String(p.poiId), name: p.poiName, count: p.listens, latitude: p.latitude, longitude: p.longitude,
    })),
  };
}

export function getTransitions(from: string, to: string, signal: AbortSignal) {
  return requestCms<{ items: Transition[] }>(`/analytics/transitions?${new URLSearchParams({ from, to })}`, { signal });
}

// During a rolling upgrade the older API only exposes paged playback logs.
async function legacyListens(from: string, to: string, filters: HeatFilters, signal: AbortSignal) {
  const first = new Date(from + 'T00:00:00+07:00');
  const end = new Date(Date.parse(to + 'T00:00:00+07:00') + 86400000);
  const counts = new Map<number, number>();
  const seen = new Set<string>();
  for (let page = 0; ; page++) {
    const logs = await listCmsPlaybackLogs({
      from: first.toISOString().slice(0, 19), to: end.toISOString().slice(0, 19), page, size: 200,
    }, signal);
    for (const log of logs.content) {
      if (log.poiId === null || seen.has(log.id)) continue;
      seen.add(log.id);
      const local = new Date(Date.parse(log.startTime + 'Z') + 7 * 3600000);
      if (local.getUTCHours() < (filters.hourFrom ?? 0) || local.getUTCHours() > (filters.hourTo ?? 23)) continue;
      if (filters.dayOfWeek && (local.getUTCDay() || 7) !== filters.dayOfWeek) continue;
      counts.set(log.poiId, (counts.get(log.poiId) ?? 0) + 1);
    }
    if (page + 1 >= logs.totalPages || !logs.content.length) break;
  }
  const points: ListenSpot[] = [];
  function add(poi: { id: number; name: string; latitude: number; longitude: number }) {
    const listens = counts.get(poi.id);
    if (listens) points.push({ poiId: poi.id, poiName: poi.name, latitude: poi.latitude, longitude: poi.longitude, listens });
    counts.delete(poi.id);
  }
  if (filters.tourId) {
    const tour = await getCmsTour(filters.tourId, signal);
    tour.pois?.forEach(item => add(item.poi));
  } else {
    for (let page = 0; counts.size; page++) {
      const pois = await listCmsPois(new URLSearchParams({ page: String(page), size: '200' }), signal);
      pois.content.forEach(add);
      if (page + 1 >= pois.totalPages || !pois.content.length) break;
    }
  }
  return points;
}
