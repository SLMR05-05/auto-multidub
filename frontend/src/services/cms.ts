import type { Role } from '@/types';
import { ApiError, apiUrl, requestJson } from './api';

interface Session {
  token: string;
  role: Role;
  email?: string;
  fullName?: string;
  expiresAt?: number;
}

const sessionKey = 'seminar.cms.session';

export function readCmsSession(): Session | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
    if (value && typeof value === 'object' && 'token' in value && typeof value.token === 'string' &&
        'role' in value && (value.role === 'ADMIN' || value.role === 'EDITOR' || value.role === 'ANALYST')) {
      const record = value as Record<string, unknown>;
      if (typeof record.expiresAt === 'number' && record.expiresAt <= Date.now()) {
        sessionStorage.removeItem(sessionKey);
        return null;
      }
      return {
        token: value.token,
        role: value.role,
        email: typeof record.email === 'string' ? record.email : undefined,
        fullName: typeof record.fullName === 'string' ? record.fullName : undefined,
        expiresAt: typeof record.expiresAt === 'number' ? record.expiresAt : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function clearCmsSession() {
  sessionStorage.removeItem(sessionKey);
}

export async function logoutCms() {
  clearCmsSession();
  try {
    await fetch(apiUrl('/api/v1/auth/logout'), { method: 'POST', credentials: 'include' });
  } catch {
    // Local session is already cleared; a failed revoke must not block logout.
  }
}

export const CMS_HOME: Record<Role, string> = {
  ADMIN: '/cms/dashboard',
  ANALYST: '/cms/dashboard',
  EDITOR: '/cms/poi',
  USER: '/cms/poi',
};

const CMS_ROUTE_ROLES: { prefix: string; roles: Role[] }[] = [
  { prefix: '/cms/users', roles: ['ADMIN'] },
  { prefix: '/cms/ai-providers', roles: ['ADMIN'] },
  { prefix: '/cms/settings', roles: ['ADMIN'] },
  { prefix: '/cms/dashboard', roles: ['ADMIN', 'ANALYST'] },
  { prefix: '/cms/analytics', roles: ['ADMIN', 'ANALYST'] },
  { prefix: '/cms/playback-logs', roles: ['ADMIN', 'ANALYST'] },
  { prefix: '/cms/devices', roles: ['ADMIN', 'ANALYST', 'EDITOR'] },
  { prefix: '/cms/poi', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/languages', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/translations', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/audio', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/tours', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/bus-stops', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/qr-codes', roles: ['ADMIN', 'EDITOR'] },
  { prefix: '/cms/publish', roles: ['ADMIN', 'EDITOR'] },
];

export function canAccessCmsPath(role: Role, pathname: string) {
  if (role === 'ADMIN') return true;
  const match = CMS_ROUTE_ROLES.find((entry) => pathname === entry.prefix || pathname.startsWith(entry.prefix + '/'));
  if (match) return match.roles.includes(role);
  return role === 'EDITOR' || role === 'ANALYST';
}

export async function loginCms(email: string, password: string) {
  const session = await requestJson<Session>('/api/v1/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (session.role !== 'ADMIN' && session.role !== 'EDITOR' && session.role !== 'ANALYST') return null;
  let expiresAt: number | undefined;
  try {
    const payload = JSON.parse(atob(session.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') expiresAt = payload.exp * 1000;
  } catch {
    // Keep the session usable even if the token payload cannot be decoded.
  }
  sessionStorage.setItem(sessionKey, JSON.stringify({
    token: session.token, role: session.role, email: session.email, fullName: session.fullName, expiresAt,
  }));
  return session.role;
}

export interface PublishResult {
  dataVersion: number;
  publishedCount: number;
  issues: { poiId: number; poiCode: string; message: string }[];
}

export function publishCatalog(token: string, poiIds?: number[]) {
  return requestJson<PublishResult>('/api/v1/admin/publish', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: poiIds ? JSON.stringify({ poiIds }) : undefined,
  });
}

export async function requestCms<T>(path: string, options: RequestInit = {}) {
  const session = readCmsSession();
  if (!session) throw new ApiError(401);
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${session.token}`);
  if (typeof options.body === 'string') headers.set('Content-Type', 'application/json');
  try {
    return await requestJson<T>(`/api/v1/admin${path}`, { ...options, headers });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearCmsSession();
      window.dispatchEvent(new Event('cms-session-expired'));
    }
    throw error;
  }
}
