import { requestCms } from './cms';

export interface OfflinePackage {
  id: number; code: string; name: string; languageCode: string;
  tourId: number | null; wardId: number | null;
  dataVersion: number; status: 'BUILDING' | 'READY' | 'FAILED';
  sizeBytes: number; checksumSha256: string | null; poiCount: number;
  errorMessage: string | null; downloadUrl: string | null;
  createdAt: string; builtAt: string | null;
}

export interface OfflinePackageInput {
  name: string;
  languageCode: string;
  tourId?: number;
  wardId?: number;
}

export function listCmsPackages(signal?: AbortSignal) {
  return requestCms<OfflinePackage[]>('/offline-packages', { signal });
}

export function createCmsPackage(input: OfflinePackageInput) {
  return requestCms<OfflinePackage>('/offline-packages', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function retryCmsPackage(id: number) {
  return requestCms<OfflinePackage>(`/offline-packages/${id}/retry`, { method: 'POST' });
}

export function deleteCmsPackage(id: number) {
  return requestCms<{ message: string }>(`/offline-packages/${id}`, { method: 'DELETE' });
}

export function pruneCmsPackages() {
  return requestCms<{ message: string }>('/offline-packages/stale', { method: 'DELETE' });
}
