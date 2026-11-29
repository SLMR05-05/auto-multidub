import { requestCms } from './cms';

export interface PlaybackLogEntry {
  id: string;
  deviceId: string;
  poiId: number | null;
  poiName?: string | null;
  triggerType: string;
  audioMode: string;
  languageCode: string;
  listenedSeconds: number;
  completed: boolean;
  validListen: boolean;
  startTime: string;
  endTime: string | null;
}

export interface PlaybackLogPage {
  content: PlaybackLogEntry[];
  totalPages: number;
  totalElements: number;
}

export function listCmsPlaybackLogs(params: {
  poiId?: number;
  triggerType?: string;
  languageCode?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (params.poiId) query.set('poiId', String(params.poiId));
  if (params.triggerType) query.set('triggerType', params.triggerType);
  if (params.languageCode) query.set('languageCode', params.languageCode);
  if (params.from) query.set('from', params.from);
  if (params.to) query.set('to', params.to);
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.size !== undefined) query.set('size', String(params.size));
  const qs = query.toString();
  return requestCms<PlaybackLogPage>(`/playback-logs${qs ? `?${qs}` : ''}`, { signal });
}