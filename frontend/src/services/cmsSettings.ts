import { requestCms } from './cms';

export function getCmsSettings(signal?: AbortSignal) {
  return requestCms<Record<string, string>>('/settings', { signal });
}

export function updateCmsSetting(key: string, value: string) {
  return requestCms<{ key: string; value: string; dataVersion: string }>(`/settings/${encodeURIComponent(key)}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
}