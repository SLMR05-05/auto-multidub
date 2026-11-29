import type { Language } from '@/types';
import { ApiError, requestJson } from './api';
import { readCmsSession } from './cms';

async function requestLanguages<T>(path: string, options: RequestInit = {}) {
  const session = readCmsSession();
  if (!session) throw new ApiError(401);
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${session.token}`);
  if (typeof options.body === 'string') headers.set('Content-Type', 'application/json');
  return requestJson<T>(`/api/v1/languages${path}`, { ...options, headers });
}

interface BackendLanguage {
  id: number;
  code: string;
  name: string;
  nativeName: string;
  localeTts: string;
  active: boolean;
  isDefault: boolean;
  orderIndex: number;
}

function adapt(item: BackendLanguage): Language {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    nativeName: item.nativeName,
    localeTts: item.localeTts,
    isActive: item.active,
    isDefault: item.isDefault,
    orderIndex: item.orderIndex,
  };
}

export function listPublicLanguages(signal?: AbortSignal) {
  return requestJson<BackendLanguage[]>('/api/v1/languages', { signal }).then((items: BackendLanguage[]) => items.map(adapt));
}

export function listCmsLanguages(signal?: AbortSignal) {
  return requestLanguages<BackendLanguage[]>('/admin', { signal }).then((items: BackendLanguage[]) => items.map(adapt));
}

export function createCmsLanguage(input: { code: string; name: string; nativeName?: string; localeTts?: string }) {
  return requestLanguages<BackendLanguage>('/admin', {
    method: 'POST',
    body: JSON.stringify({
      code: input.code,
      name: input.name,
      nativeName: input.nativeName ?? input.name,
      localeTts: input.localeTts ?? input.code,
    }),
  }).then(adapt);
}

export function updateCmsLanguage(id: number, input: Partial<{ name: string; nativeName: string; localeTts: string; active: boolean }>) {
  return requestLanguages<BackendLanguage>(`/admin/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  }).then(adapt);
}

export function toggleCmsLanguage(id: number, active: boolean) {
  return requestLanguages<BackendLanguage>(`/admin/${id}/active?active=${active}`, { method: 'PUT' }).then(adapt);
}

export function reorderCmsLanguages(ids: number[]) {
  return requestLanguages<void>('/admin/order', {
    method: 'PUT',
    body: JSON.stringify({ ids }),
  });
}

export function deleteCmsLanguage(id: number) {
  return requestLanguages<{ message: string }>(`/admin/${id}`, { method: 'DELETE' });
}