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

export function getHeatmap(from: string, to: string, params: { hourFrom?: number; hourTo?: number; dayOfWeek?: number; tourId?: number } = {}, signal?: AbortSignal) {
  const range = new URLSearchParams({ from, to });
  if (params.hourFrom !== undefined) range.set('hourFrom', String(params.hourFrom));
  if (params.hourTo !== undefined) range.set('hourTo', String(params.hourTo));
  if (params.dayOfWeek !== undefined) range.set('dayOfWeek', String(params.dayOfWeek));
  if (params.tourId !== undefined) range.set('tourId', String(params.tourId));
  return Promise.all([
    requestCms<Heatmap>(`/analytics/heatmap?${range}`, { signal }),
    requestCms<{ items: Transition[] }>(`/analytics/transitions?${range}`, { signal }),
  ]);
}
