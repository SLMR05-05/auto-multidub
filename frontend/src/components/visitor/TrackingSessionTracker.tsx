'use client';

import { useEffect } from 'react';
import { apiUrl } from '@/services/api';
import { getAccessToken } from '@/services/auth';
import { getDeviceId } from '@/stores/playerStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAuthStore } from '@/stores/authStore';

interface Point { latitude: number; longitude: number; accuracy: number; recordedAt: string }

export default function TrackingSessionTracker() {
  const consent = useSettingsStore((state) => state.analyticsConsent);
  const gpsMode = useSettingsStore((state) => state.gpsMode);
  const token = useAuthStore((state) => state.user?.token);

  useEffect(() => {
    if (!consent || !token || typeof navigator === 'undefined' || !navigator.geolocation) return;

    const sessionId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID() : 'track-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    const deviceId = getDeviceId();
    const buffer: Point[] = [];
    let started = false;
    let stopped = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const authHeader = (): Record<string, string> => {
      const token = getAccessToken();
      return token ? { Authorization: `Bearer ${token}` } : {};
    };

    const post = async (path: string, body: unknown, keepalive = false) => {
      const res = await fetch(apiUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(body),
        keepalive,
      });
      if (!res.ok) throw new Error('tracking ' + res.status);
      return res;
    };

    const start = async (attempt = 0) => {
      if (stopped) return;
      try {
        await post('/api/v1/app/tracking/sessions', {
          id: sessionId, deviceId, startedAt: new Date().toISOString().slice(0, 19),
        });
        if (!stopped) {
          started = true;
        }
      } catch {
        if (attempt < 3 && !stopped) retryTimer = setTimeout(() => void start(attempt + 1), 3000 * (attempt + 1));
      }
    };

    const flush = async (attempt = 0) => {
      if (!started || buffer.length === 0) return;
      const batch = buffer.splice(0, 50);
      try {
        await post(`/api/v1/app/tracking/sessions/${sessionId}/points`, { points: batch });
      } catch (err) {
        buffer.unshift(...batch);
        if (attempt < 2 && !stopped) retryTimer = setTimeout(() => void flush(attempt + 1), 2000 * (attempt + 1));
      }
    };

    const end = () => {
      if (!started) return;
      started = false;
      try {
        void post(`/api/v1/app/tracking/sessions/${sessionId}/end`, { endedAt: new Date().toISOString().slice(0, 19) }, true).catch(() => undefined);
      } catch {
        void post(`/api/v1/app/tracking/sessions/${sessionId}/end`, {}, true).catch(() => undefined);
      }
    };

    const watch = navigator.geolocation.watchPosition(
      (position) => {
        buffer.push({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          recordedAt: new Date().toISOString().slice(0, 19),
        });
        if (buffer.length >= 10) void flush();
      },
      () => undefined,
      {
        enableHighAccuracy: gpsMode === 'ACCURATE',
        maximumAge: gpsMode === 'SAVER' ? 120000 : 30000,
        timeout: 20000,
      },
    );

    void start();
    const flushTimer = setInterval(() => void flush(), 30000);

    const onPageHide = () => { void flush(); end(); };
    window.addEventListener('pagehide', onPageHide);

    return () => {
      stopped = true;
      navigator.geolocation.clearWatch(watch);
      clearInterval(flushTimer);
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener('pagehide', onPageHide);
      void flush();
      end();
    };
  }, [consent, gpsMode, token]);

  return null;
}
