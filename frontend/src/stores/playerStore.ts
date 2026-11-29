'use client';

import { create } from 'zustand';
import type { Poi, AudioMode } from '@/types';
import * as offlineDb from '@/lib/offlineDb';
import { apiUrl } from '@/services/api';

let ephemeralDeviceId = '';

function randomDeviceId(): string {
  const suffix = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 18)
    : Math.random().toString(36).substring(2, 12);
  return 'dev-' + suffix;
}

export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'dev-ssr';
  try {
    let id = localStorage.getItem('seminar.visitor.device_id');
    if (!id) {
      id = randomDeviceId();
      localStorage.setItem('seminar.visitor.device_id', id);
    }
    return id;
  } catch {
    if (!ephemeralDeviceId) ephemeralDeviceId = randomDeviceId();
    return ephemeralDeviceId;
  }
}

export function getClientPlatform() {
  if (typeof window === 'undefined') return { deviceType: 'WEB', osVersion: 'Web', appVersion: 'Web 1.0' };
  const ua = navigator.userAgent;

  // 1. Phân loại dòng máy / thiết bị
  let deviceName = 'PC/Laptop';
  if (/iPhone/i.test(ua)) deviceName = 'iPhone';
  else if (/iPad/i.test(ua)) deviceName = 'iPad';
  else if (/Android/i.test(ua)) {
    const match = ua.match(/;\s*([^;)]+)\s*Build/i);
    deviceName = match && match[1] ? match[1].replace(/Build\/.*/i, '').trim() : (/Mobile/i.test(ua) ? 'Android Phone' : 'Android Tablet');
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    deviceName = 'MacBook/Mac';
  } else if (/Windows/i.test(ua)) {
    deviceName = 'Windows PC';
  }

  // 2. Hệ điều hành & phiên bản
  let os = 'Windows';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    const v = ua.match(/OS (\d+[._]\d+)/i);
    os = v ? `iOS ${v[1].replace('_', '.')}` : 'iOS';
  } else if (/Android/i.test(ua)) {
    const v = ua.match(/Android (\d+(\.\d+)?)/i);
    os = v ? `Android ${v[1]}` : 'Android';
  } else if (/Windows NT 10.0/i.test(ua)) {
    os = 'Win 10/11';
  } else if (/Macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  // 3. Trình duyệt / Ứng dụng quét mã
  let browser = 'Browser';
  if (/Zalo/i.test(ua)) browser = 'Zalo App';
  else if (/FBAN|FBAV/i.test(ua)) browser = 'Facebook';
  else if (/TikTok/i.test(ua)) browser = 'TikTok';
  else if (/Edg/i.test(ua)) browser = 'Edge';
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/Chrome/i.test(ua)) browser = 'Chrome';
  else if (/Safari/i.test(ua)) browser = 'Safari';
  else if (/Firefox/i.test(ua)) browser = 'Firefox';

  const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone;
  const isApp = Boolean(isStandalone || /AutoMultidubApp|wv/i.test(ua));

  const osVersion = `${deviceName} (${os})`.slice(0, 48);
  const appVersion = `${browser}${isApp ? ' [App]' : ''}`.slice(0, 20);

  return {
    deviceType: isApp ? 'APP' : 'WEB',
    osVersion,
    appVersion,
  };
}

async function reportPlayback(log: {
  poiId: number;
  triggerType: 'MANUAL' | 'GPS' | 'QR';
  audioMode: 'PRERECORDED' | 'TTS';
  languageCode: string;
  qrCode?: string;
  startTime: Date;
  listenedSeconds: number;
  completed: boolean;
}) {
  try {
    const platform = getClientPlatform();
    const payload = {
      logs: [
        {
          id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
          deviceId: getDeviceId(),
          poiId: log.poiId,
          triggerType: log.triggerType,
          audioMode: log.audioMode,
          languageCode: log.languageCode || 'vi',
          qrCode: log.qrCode,
          startTime: log.startTime.toISOString().slice(0, 19),
          endTime: new Date().toISOString().slice(0, 19),
          listenedSeconds: Math.max(0, Math.round(log.listenedSeconds)),
          completed: log.completed,
          deviceType: platform.deviceType,
          osVersion: platform.osVersion,
        },
      ],
    };
    await fetch(apiUrl('/api/v1/app/playback-logs'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Fail silently so telemetry never interferes with player UI
  }
}

interface PlayerState {
  currentPoi: Poi | null;
  isPlaying: boolean;
  audioMode: AudioMode;
  progress: number;
  currentTime: number;
  duration: number;
  playbackRate: number;
  error: string | null;
  autoPlayEnabled: boolean;
  cooldowns: Record<number, number>;

  playPoi: (poi: Poi, manual?: boolean, trigger?: 'MANUAL' | 'GPS' | 'QR', qrCode?: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  seek: (seconds: number) => void;
  setPlaybackRate: (rate: number) => void;
  toggleAutoPlay: () => void;
  isCooldown: (poiId: number) => boolean;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  let audio: HTMLAudioElement | null = null;
  let speech: SpeechSynthesisUtterance | null = null;
  let generation = 0;
  const audioQueue: { poi: Poi; priority: number; enqueuedAt: number }[] = [];

  let activeSession: {
    poi: Poi;
    trigger: 'MANUAL' | 'GPS' | 'QR';
    mode: 'PRERECORDED' | 'TTS';
    start: Date;
    qrCode?: string;
    reported: boolean;
  } | null = null;

  function flushPlayback(completed = false) {
    if (!activeSession || activeSession.reported) return;
    const session = activeSession;
    session.reported = true;
    const listened = Math.round(audio ? audio.currentTime : get().currentTime);
    if (listened < 2 && !completed) return;

    const translation = session.poi.translations?.[0];
    const lang = translation?.languageCode ?? 'vi';

    void reportPlayback({
      poiId: session.poi.id,
      triggerType: session.trigger,
      audioMode: session.mode,
      languageCode: lang,
      qrCode: session.qrCode,
      startTime: session.start,
      listenedSeconds: completed && Number.isFinite(audio?.duration) ? Math.round(audio!.duration) : listened,
      completed,
    });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => flushPlayback(false));
    window.addEventListener('pagehide', () => flushPlayback(false));
  }

  function release() {
    flushPlayback(false);
    activeSession = null;
    generation += 1;
    if (audio) {
      const previous = audio;
      audio = null;
      previous.pause();
      previous.removeAttribute('src');
      previous.load();
    }
    if (speech) {
      speech = null;
      window.speechSynthesis.cancel();
    }
  }

  function markStarted(poi: Poi) {
    set((state) => {
      const cooldowns = { ...state.cooldowns, [poi.id]: Date.now() };
      try { localStorage.setItem('seminar.cooldowns', JSON.stringify(cooldowns)); } catch { /* ignore */ }
      return { isPlaying: true, error: null, cooldowns };
    });
  }

  function startSpeech(poi: Poi) {
    const translation = poi.translations?.[0];
    const text = translation?.narrationScript.trim();
    if (!text || !('speechSynthesis' in window)) {
      set({ isPlaying: false, error: 'Điểm này chưa có nội dung âm thanh khả dụng.' });
      return;
    }
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = translation?.languageCode ?? 'vi';
    voice.rate = get().playbackRate;
    speech = voice;
    set({ audioMode: 'TTS', currentTime: 0, duration: 0, progress: 0 });
    voice.onstart = () => { if (speech === voice) markStarted(poi); };
    voice.onend = () => {
      if (speech !== voice) return;
      flushPlayback(true);
      speech = null;
      set({ isPlaying: false, progress: 100 });
    };
    voice.onerror = () => {
      if (speech !== voice) return;
      speech = null;
      set({ isPlaying: false, error: 'Trình duyệt không thể đọc bài thuyết minh.' });
    };
    window.speechSynthesis.speak(voice);
  }

  return {
    currentPoi: null,
    isPlaying: false,
    audioMode: 'PRERECORDED',
    progress: 0,
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    error: null,
    autoPlayEnabled: true,
    cooldowns: (typeof window !== 'undefined' ? (() => { try { return JSON.parse(localStorage.getItem('seminar.cooldowns') || '{}'); } catch { return {}; } })() : {}),

    isCooldown: (poiId) => {
      const lastPlayed = get().cooldowns[poiId];
      return lastPlayed != null && Date.now() - lastPlayed < 30 * 60 * 1000;
    },

    playPoi: async (poi, manual = false, trigger, qrCode) => {
      const triggerType: 'MANUAL' | 'GPS' | 'QR' = trigger ?? (manual ? 'MANUAL' : 'GPS');
      // GPS auto-play respects queue: if audio is playing, enqueue instead of interrupting.
      if (triggerType === 'GPS' && get().isPlaying) {
        if (audioQueue.length < 3) {
          audioQueue.push({ poi, priority: poi.priority ?? 3, enqueuedAt: Date.now() });
          audioQueue.sort((a, b) => b.priority - a.priority || a.enqueuedAt - b.enqueuedAt);
        }
        return;
      }
      // Manual/QR clears the queue and plays immediately.
      if (triggerType !== 'GPS') audioQueue.length = 0;
      if (!manual && triggerType === 'GPS' && get().isCooldown(poi.id)) return;

      // Offline media resolution: prefer cached blob when offline
      const source0 = poi.audios?.[0];
      if (source0?.audioUrl && typeof caches !== 'undefined') {
        try {
          const basename = source0.audioUrl.split('/').pop();
          if (basename) {
            const cacheNames = await caches.keys();
            for (const name of cacheNames) {
              const cache = await caches.open(name);
              const requests = await cache.keys();
              const match = requests.find((r) => r.url.endsWith('/' + basename) || r.url.endsWith(basename));
              if (match) {
                const resp = await cache.match(match);
                if (resp) {
                  const blob = await resp.blob();
                  source0.audioUrl = URL.createObjectURL(blob);
                  break;
                }
              }
            }
            // IndexedDB fallback
            if (source0.audioUrl && source0.audioUrl.startsWith('http')) {
              const keys = await offlineDb.getAllPackages().catch(() => []);
              for (const pkg of keys) {
                const blob = await offlineDb.getFile(pkg.id, basename).catch(() => null);
                if (blob) { source0.audioUrl = URL.createObjectURL(blob); break; }
              }
            }
          }
        } catch { /* ignore */ }
      }

      release();
      const source = poi.audios?.[0];
      const mode: 'PRERECORDED' | 'TTS' = source ? 'PRERECORDED' : 'TTS';

      activeSession = {
        poi,
        trigger: triggerType,
        mode,
        start: new Date(),
        qrCode,
        reported: false,
      };

      set({
        currentPoi: poi, isPlaying: false, error: null, currentTime: 0, progress: 0,
        duration: source?.durationSeconds ?? 0, audioMode: mode,
      });
      if (!source) {
        startSpeech(poi);
        return;
      }
      const player = new Audio(source.audioUrl);
      audio = player;
      const current = generation;
      player.playbackRate = get().playbackRate;
      function updateProgress() {
        if (audio !== player || !Number.isFinite(player.duration) || player.duration <= 0) return;
        set({ currentTime: player.currentTime, duration: player.duration,
          progress: Math.min(100, 100 * player.currentTime / player.duration) });
      }
      player.addEventListener('loadedmetadata', updateProgress);
      player.addEventListener('timeupdate', updateProgress);
      player.addEventListener('playing', () => { if (audio === player) markStarted(poi); });
      player.addEventListener('ended', () => {
        if (audio === player) {
          flushPlayback(true);
          set({ isPlaying: false });
          // process queued GPS items (TTL 60s)
          const now = Date.now();
          while (audioQueue.length > 0 && now - audioQueue[0].enqueuedAt > 60000) audioQueue.shift();
          const next = audioQueue.shift();
          if (next) {
            setTimeout(() => get().playPoi(next.poi, false, 'GPS'), 0);
          }
        }
      });
      player.addEventListener('error', () => {
        if (audio !== player) return;
        release();
        startSpeech(poi);
      });
      void player.play().catch((failure: unknown) => {
        if (generation !== current || audio !== player) return;
        if (failure instanceof DOMException && failure.name === 'NotAllowedError') {
          set({ isPlaying: false, error: 'Bấm Phát để cho phép trình duyệt mở âm thanh.' });
        } else if (player.error) {
          release();
          startSpeech(poi);
        } else {
          set({ isPlaying: false, error: 'Không phát được âm thanh. Vui lòng thử lại.' });
        }
      });
    },

    pause: () => {
      audio?.pause();
      if (speech) window.speechSynthesis.pause();
      set({ isPlaying: false });
    },
    resume: () => {
      const player = audio;
      if (player) {
        void player.play().catch(() => {
          if (audio === player) set({ isPlaying: false, error: 'Không thể tiếp tục phát âm thanh.' });
        });
      } else if (speech) {
        window.speechSynthesis.resume();
        set({ isPlaying: true });
      } else {
        const poi = get().currentPoi;
        if (poi) get().playPoi(poi, true);
      }
    },
    stop: () => {
      release();
      set({ isPlaying: false, currentPoi: null, currentTime: 0, duration: 0, progress: 0, error: null });
    },
    seek: (seconds) => {
      if (audio && Number.isFinite(seconds) && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.max(0, Math.min(seconds, audio.duration));
      }
    },
    setPlaybackRate: (rate) => {
      if (audio) audio.playbackRate = rate;
      set({ playbackRate: rate });
    },
    toggleAutoPlay: () => set((state) => ({ autoPlayEnabled: !state.autoPlayEnabled })),
  };
});
