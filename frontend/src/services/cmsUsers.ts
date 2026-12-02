import type { AppUser, Role } from '@/types';
import { requestCms } from './cms';

interface UserResponse {
  id: number; email: string; fullName: string; role: string; active: boolean;
  failedLoginAttempts: number; lockedUntil: string | null; createdAt: string;
}

function adapt(response: UserResponse): AppUser {
  return { id: response.id, email: response.email, fullName: response.fullName,
    role: response.role as Role, isActive: response.active,
    failedLoginAttempts: response.failedLoginAttempts, lockedUntil: response.lockedUntil };
}

export function listCmsUsers(params?: { search?: string; role?: string; active?: boolean }, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.role) query.set('role', params.role);
  if (params?.active !== undefined) query.set('active', String(params.active));
  const qs = query.toString();
  return requestCms<UserResponse[]>(`/users${qs ? `?${qs}` : ''}`, { signal }).then((items) => items.map(adapt));
}

export function createCmsUser(input: { email: string; password: string; fullName: string; role: Role }) {
  return requestCms<UserResponse>('/users', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then(adapt);
}

export function setCmsUserActive(id: number, active: boolean) {
  return requestCms<UserResponse>(`/users/${id}/${active ? 'unlock' : 'lock'}`, { method: 'PUT' }).then(adapt);
}

export function updateCmsUser(id: number, input: { fullName: string; role: Role; active: boolean }) {
  return requestCms<UserResponse>(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  }).then(adapt);
}

export function resetCmsUserPassword(id: number, password: string) {
  return requestCms<{ message: string }>(`/users/${id}/password`, {
    method: 'PUT',
    body: JSON.stringify({ password }),
  });
}