import { requestCms, readCmsSession } from './cms';
import { apiUrl } from './api';

interface Dashboard {
  from: string;
  to: string;
  sessions: number;
  totalListens: number;
  validListens: number;
  completionRate: number;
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

export function getDashboard(signal: AbortSignal, params?: { from?: string; to?: string; languageCode?: string; triggerType?: string; tourId?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.from) query.set('from', params.from);
  if (params?.to) query.set('to', params.to);
  if (params?.languageCode) query.set('languageCode', params.languageCode);
  if (params?.triggerType) query.set('triggerType', params.triggerType);
  if (params?.tourId) query.set('tourId', String(params.tourId));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return Promise.all([
    requestCms<Dashboard>(`/analytics/dashboard${params?.from || params?.to ? `?${new URLSearchParams({ ...(params?.from ? { from: params.from } : {}), ...(params?.to ? { to: params.to } : {}) })}` : ''}`, { signal }),
    requestCms<{ items: TopPoi[] }>(`/analytics/top-pois${qs ? `?${qs}` : ''}`, { signal }),
  ]);
}

export async function exportDashboardCsv(from: string, to: string) {
  const session = readCmsSession();
  const query = new URLSearchParams();
  if (from) query.set('from', from);
  if (to) query.set('to', to);
  const res = await fetch(`${apiUrl('/api/v1/admin/analytics/export.csv')}?${query}`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!res.ok) throw new Error('Xuất CSV thất bại');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'analytics.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportHeatmapCsv(from: string, to: string, params: { hourFrom?: number; hourTo?: number; dayOfWeek?: number; tourId?: number } = {}) {
  const session = readCmsSession();
  const query = new URLSearchParams({ from, to });
  if (params.hourFrom !== undefined) query.set('hourFrom', String(params.hourFrom));
  if (params.hourTo !== undefined) query.set('hourTo', String(params.hourTo));
  if (params.dayOfWeek !== undefined) query.set('dayOfWeek', String(params.dayOfWeek));
  if (params.tourId !== undefined) query.set('tourId', String(params.tourId));
  const res = await fetch(`${apiUrl('/api/v1/admin/analytics/heatmap/export.csv')}?${query}`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!res.ok) throw new Error('Xuất CSV heatmap thất bại');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'heatmap.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
