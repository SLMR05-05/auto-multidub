export const HISTORY_UPDATED = 'seminar:history-updated';

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  userId: number;
  email: string;
  fullName: string;
  role: string;
}

let accessToken: string | null = null;
const SESSION_HINT_KEY = 'seminar.visitor.session';

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/**
 * Anonymous visitors must never trigger a refresh call (and its 401 noise).
 * The hint is only set after an explicit sign-in on this device.
 *
 * ponytail: a browser that still holds an httpOnly refresh cookie but lost
 * localStorage (cleared data, other browser profile) starts as guest. Upgrade
 * to a 200/401 session probe endpoint if silent SSO becomes a requirement.
 */
export function hasSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setSessionHint(active: boolean) {
  try {
    if (active) localStorage.setItem(SESSION_HINT_KEY, '1');
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // storage can be unavailable in private mode; the in-memory session still works
  }
}

export function clearSessionHint() {
  setSessionHint(false);
}

async function authRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_ORIGIN}${path}`, { ...init, headers, credentials: 'include', cache: 'no-store' });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.message === 'string' ? body.message : `API HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function register(email: string, password: string, fullName: string) {
  const result = await authRequest<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, fullName }),
  });
  setAccessToken(result.token);
  setSessionHint(true);
  return result;
}

export async function login(email: string, password: string) {
  const result = await authRequest<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAccessToken(result.token);
  setSessionHint(true);
  return result;
}

export async function refresh() {
  const result = await authRequest<{ token: string; tokenType: string }>('/api/v1/auth/refresh', {
    method: 'POST',
  });
  setAccessToken(result.token);
  setSessionHint(true);
  return result;
}

export async function logout() {
  await authRequest<void>('/api/v1/auth/logout', { method: 'POST' });
  setAccessToken(null);
  setSessionHint(false);
}

export async function getProfile() {
  return authRequest<{ id: number; email: string; fullName: string; avatarUrl: string | null; phone: string | null; role: string }>(
    '/api/v1/user/profile',
  );
}

export async function updateProfile(payload: { fullName?: string; phone?: string; avatarUrl?: string }) {
  return authRequest('/api/v1/user/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export interface FavoritePoi {
  poiId: number;
  poiName: string | null;
  poiCode: string | null;
}

export async function getFavorites() {
  return authRequest<FavoritePoi[]>('/api/v1/user/favorites');
}

export async function addFavorite(poiId: number) {
  await authRequest<void>(`/api/v1/user/favorites/${poiId}`, { method: 'POST' });
}

export async function removeFavorite(poiId: number) {
  await authRequest<void>(`/api/v1/user/favorites/${poiId}`, { method: 'DELETE' });
}

export interface PlaybackHistoryItem {
  id: string;
  poiId: number | null;
  triggerType: string;
  audioMode: string;
  languageCode: string;
  listenedSeconds: number;
  completed: boolean;
  validListen: boolean;
  startTime: string;
}

export async function getHistory() {
  return authRequest<PlaybackHistoryItem[]>('/api/v1/user/history');
}

export async function deleteAccount() {
  await authRequest<void>('/api/v1/user/account', { method: 'DELETE' });
  setAccessToken(null);
  setSessionHint(false);
}

export async function loginWithGoogle(idToken: string) {
  const result = await authRequest<AuthResponse>('/api/v1/auth/oauth2/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  setAccessToken(result.token);
  setSessionHint(true);
  return result;
}

export async function loginWithApple(idToken: string) {
  const result = await authRequest<AuthResponse>('/api/v1/auth/oauth2/apple', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  setAccessToken(result.token);
  setSessionHint(true);
  return result;
}

export async function loginWithFacebook(accessToken: string) {
  const result = await authRequest<AuthResponse>('/api/v1/auth/oauth2/facebook', {
    method: 'POST',
    body: JSON.stringify({ accessToken }),
  });
  setAccessToken(result.token);
  setSessionHint(true);
  return result;
}