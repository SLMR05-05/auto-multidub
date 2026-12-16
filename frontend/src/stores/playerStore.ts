'use client';

import { create } from 'zustand';
import type { Poi, AudioMode } from '@/types';
import * as offlineDb from '@/lib/offlineDb';
import { apiUrl } from '@/services/api';
import { getAccessToken, HISTORY_UPDATED } from '@/services/auth';
import { useAuthStore } from '@/stores/authStore';
import { findVoice } from '@/utils/speechVoice';
import { useLanguageStore } from '@/stores/languageStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { splitSpeech } from '@/utils/ttsChunk';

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
  id: string;
  token: string | null;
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
          id: log.id,
          progress: true,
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
    const response = await fetch(apiUrl('/api/v1/app/playback-logs'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(log.token ? { Authorization: 'Bearer ' + log.token } : {}),
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (!response.ok) return false;
    const result = await response.json();
    if (result.accepted && log.token) window.dispatchEvent(new Event(HISTORY_UPDATED));
    return result.accepted > 0 || result.duplicates > 0;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Media Session: lock-screen / headset controls + metadata (FR-NAR-09)
// ---------------------------------------------------------------------------

function mediaSession(): MediaSession | null {
  return typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : null;
}

function setMediaPlaybackState(state: MediaSessionPlaybackState) {
  const session = mediaSession();
  if (session) session.playbackState = state;
}

function setMediaMetadata(poi: Poi) {
  const session = mediaSession();
  if (!session || typeof MediaMetadata === 'undefined') return;
  try {
    const image = poi.images?.[0]?.imageUrl;
    session.metadata = new MediaMetadata({
      title: poi.name,
      artist: poi.translations?.[0]?.title || 'Thuyết minh tự động',
      album: 'Quận 4 Audio Guide',
      artwork: image
        ? [{ src: new URL(image, window.location.origin).href, sizes: '512x512', type: 'image/jpeg' }]
        : [],
    });
  } catch { /* invalid artwork URL or unsupported metadata */ }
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
  cooldowns: Record<number, number>;

  playPoi: (poi: Poi, manual?: boolean, trigger?: 'MANUAL' | 'GPS' | 'QR', qrCode?: string) => void;
  preparePoi: (poi: Poi) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  seek: (seconds: number) => void;
  setPlaybackRate: (rate: number) => void;
  isCooldown: (poi: Poi) => boolean;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  let audio: HTMLAudioElement | null = null;
  let speech: SpeechSynthesisUtterance | null = null;
  let speechPoi: Poi | null = null;
  let speechPaused = false;
  let generation = 0;
  let playRequest = 0;
  const audioQueue: { poi: Poi; priority: number; enqueuedAt: number }[] = [];

  let activeSession: {
    poi: Poi;
    trigger: 'MANUAL' | 'GPS' | 'QR';
    mode: 'PRERECORDED' | 'TTS';
    start: Date;
    qrCode?: string;
    id: string;
    userId?: number;
    lastSent: number;
    finished: boolean;
    elapsedMs: number;
    playingSince: number | null;
  } | null = null;

  let progressTimer: ReturnType<typeof setInterval> | undefined;
  let speechTimer: ReturnType<typeof setInterval> | undefined;
  let updateSpeechProgress: (() => void) | undefined;

  function elapsedSeconds(session: NonNullable<typeof activeSession>) {
    const running = session.playingSince === null ? 0 : performance.now() - session.playingSince;
    return (session.elapsedMs + running) / 1000;
  }

  function trackProgress() {
    if (!activeSession || activeSession.playingSince !== null || activeSession.finished) return;
    activeSession.playingSince = performance.now();
    if (updateSpeechProgress) speechTimer = setInterval(() => updateSpeechProgress?.(), 200);
    progressTimer = setInterval(() => flushPlayback(false, true), 2000);
  }

  function pauseProgress() {
    clearInterval(progressTimer);
    clearInterval(speechTimer);
    if (activeSession && activeSession.playingSince !== null) {
      activeSession.elapsedMs += performance.now() - activeSession.playingSince;
      activeSession.playingSince = null;
    }
  }

  function flushPlayback(completed = false, periodic = false) {
    if (completed) pauseProgress();
    const session = activeSession;
    if (!session || session.finished) return;
    const listened = Math.round(audio ? audio.currentTime : elapsedSeconds(session));
    if (!completed && (listened < 2 || listened <= session.lastSent)) return;
    if (periodic && session.lastSent && listened < session.lastSent + 10) return;
    // Never transfer an in-flight listen to someone else on this browser.
    if (session.userId !== useAuthStore.getState().user?.userId) return;
    const token = session.userId ? getAccessToken() : null;
    if (session.userId && !token) return;
    session.lastSent = listened;
    session.finished = completed;

    const translation = session.poi.translations?.[0];
    const lang = session.mode === 'PRERECORDED'
      ? session.poi.audios?.[0]?.languageCode : translation?.languageCode;

    void reportPlayback({
      id: session.id,
      token,
      poiId: session.poi.id,
      triggerType: session.trigger,
      audioMode: session.mode,
      languageCode: lang ?? 'vi',
      qrCode: session.qrCode,
      startTime: session.start,
      listenedSeconds: completed && Number.isFinite(audio?.duration) ? Math.round(audio!.duration) : listened,
      completed,
    }).then(saved => {
      if (!saved && session.lastSent === listened) {
        session.lastSent = 0;
        session.finished = false;
      }
    });
  }

  function updateMediaPosition() {
    const session = mediaSession();
    if (!session || typeof session.setPositionState !== 'function' || !audio) return;
    const { duration, currentTime, playbackRate } = audio;
    if (!Number.isFinite(duration) || duration <= 0) return;
    try {
      session.setPositionState({
        duration,
        playbackRate,
        position: Math.min(Math.max(0, currentTime), duration),
      });
    } catch { /* ignore unsupported */ }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => flushPlayback(false));
    window.addEventListener('pagehide', () => flushPlayback(false));
  }

  function release() {
    pauseProgress();
    flushPlayback(false);
    activeSession = null;
    updateSpeechProgress = undefined;
    generation += 1;
    speechPoi = null;
    speechPaused = false;
    if (audio) {
      const previous = audio;
      audio = null;
      previous.pause();
      if (previous.src.startsWith('blob:')) URL.revokeObjectURL(previous.src);
      previous.removeAttribute('src');
      previous.load();
    }
    if (speech) {
      speech = null;
      window.speechSynthesis.cancel();
    }
  }

  function markStarted(poi: Poi) {
    trackProgress();
    set((state) => {
      const cooldowns = { ...state.cooldowns, [poi.id]: Date.now() };
      try { localStorage.setItem('seminar.cooldowns', JSON.stringify(cooldowns)); } catch { /* ignore */ }
      return { isPlaying: true, error: null, cooldowns };
    });
  }

  async function startSpeech(poi: Poi) {
    const { currentLang, languages } = useLanguageStore.getState();
    const translation = poi.translations?.find(item => item.languageCode === currentLang);
    set({ audioMode: 'TTS', isPlaying: false, currentTime: 0, duration: 0, progress: 0 });
    if (!translation) {
      set({ error: 'Chưa có bản thuyết minh cho ngôn ngữ này.' });
      return;
    }
    const text = translation?.narrationScript.trim();
    if (!text || !('speechSynthesis' in window)) {
      set({ isPlaying: false, error: !text ? 'Điểm này chưa có nội dung âm thanh khả dụng.'
        : 'Thiết bị chưa có giọng đọc cho ngôn ngữ này. Hãy cài thêm giọng đọc hoặc chọn ngôn ngữ khác.' });
      return;
    }
    const session = activeSession;
    const locale = languages.find(l => l.code === currentLang)?.localeTts || currentLang;
    const selectedVoice = await findVoice(locale).catch(() => undefined);
    if (!session || session !== activeSession || currentLang !== useLanguageStore.getState().currentLang) return;
    if (!selectedVoice) {
      set({ error: 'Thiết bị chưa có giọng đọc cho ngôn ngữ này. Hãy cài thêm giọng đọc hoặc chọn ngôn ngữ khác.' });
      return;
    }
    const chunks = splitSpeech(text);
    const totalChars = chunks.reduce((sum, chunk) => sum + chunk.length, 0) || 1;
    let spokenChars = 0;
    let index = 0;

    speechPoi = poi;
    speechPaused = false;

    const speakNext = () => {
      if (speechPoi !== poi) return;
      if (index >= chunks.length) {
        speech = null;
        speechPoi = null;
        updateSpeechProgress = undefined;
        flushPlayback(true);
        setMediaPlaybackState('paused');
        set({ isPlaying: false, progress: 100, currentTime: elapsedSeconds(session) });
        return;
      }
      const chunk = chunks[index++];
      const voice = new SpeechSynthesisUtterance(chunk);
      voice.lang = selectedVoice.lang;
      voice.voice = selectedVoice;
      voice.rate = get().playbackRate * useSettingsStore.getState().ttsSpeed;
      speech = voice;
      // Some voices never send word boundaries. Estimate only the visual
      // progress between events, reserving 100% for the final onend.
      const charsPerSecond = (/^(zh|ja)/i.test(locale) ? 4.5 : 13) * voice.rate;
      let anchorTime = elapsedSeconds(session);
      let anchorIndex = 0;
      const tick = () => {
        if (speech !== voice || speechPaused || session.playingSince === null) return;
        const seconds = elapsedSeconds(session);
        const offset = anchorIndex + Math.max(0, seconds - anchorTime) * charsPerSecond;
        const ratio = (spokenChars + Math.min(chunk.length * 0.98, offset)) / totalChars;
        set({ currentTime: seconds, progress: Math.max(get().progress, Math.min(99, ratio * 100)) });
      };
      updateSpeechProgress = tick;
      voice.onstart = () => {
        if (speech !== voice || speechPaused) return;
        anchorTime = elapsedSeconds(session);
        markStarted(poi);
        setMediaPlaybackState('playing');
      };
      voice.onboundary = (event) => {
        if (speech !== voice || speechPaused || event.charIndex < anchorIndex || event.charIndex >= chunk.length) return;
        anchorTime = elapsedSeconds(session);
        anchorIndex = event.charIndex;
        tick();
      };
      voice.onend = () => {
        if (speech !== voice) return;
        spokenChars += chunk.length;
        set({ progress: Math.min(99, 100 * spokenChars / totalChars) });
        speakNext();
      };
      voice.onerror = (event) => {
        if (speech !== voice) return;
        const reason = (event as SpeechSynthesisErrorEvent).error;
        pauseProgress();
        flushPlayback();
        updateSpeechProgress = undefined;
        speech = null;
        speechPoi = null;
        if (reason === 'interrupted' || reason === 'canceled') {
          set({ isPlaying: false });
          return;
        }
        set({ isPlaying: false, error: 'Trình duyệt không thể đọc bài thuyết minh.' });
      };
      window.speechSynthesis.speak(voice);
      // Keep pause state across chunk boundaries.
      if (speechPaused) window.speechSynthesis.pause();
    };

    speakNext();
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
    cooldowns: (typeof window !== 'undefined' ? (() => { try { return JSON.parse(localStorage.getItem('seminar.cooldowns') || '{}'); } catch { return {}; } })() : {}),

    isCooldown: (poi) => {
      const lastPlayed = get().cooldowns[poi.id];
      const minutes = poi.cooldownMinutes ?? 30;
      return lastPlayed != null && Date.now() - lastPlayed < minutes * 60 * 1000;
    },

    preparePoi: (poi) => {
      get().stop();
      const source = poi.audios?.[0];
      set({ currentPoi: poi, audioMode: source ? 'PRERECORDED' : 'TTS', duration: source?.durationSeconds ?? 0 });
      setMediaMetadata(poi);
    },

    playPoi: async (poi, manual = false, trigger, qrCode) => {
      const triggerType: 'MANUAL' | 'GPS' | 'QR' = trigger ?? (manual ? 'MANUAL' : 'GPS');
      // GPS auto-play respects cooldown before any queue work.
      if (triggerType === 'GPS' && get().isCooldown(poi)) return;
      // GPS auto-play respects queue: if audio is playing, enqueue instead of interrupting.
      if (triggerType === 'GPS' && get().isPlaying) {
        const queued = audioQueue.some((q) => q.poi.id === poi.id);
        if (!queued && audioQueue.length < 3) {
          audioQueue.push({ poi, priority: poi.priority ?? 3, enqueuedAt: Date.now() });
          audioQueue.sort((a, b) => b.priority - a.priority || a.enqueuedAt - b.enqueuedAt);
        }
        return;
      }
      // Manual/QR clears the queue and plays immediately.
      if (triggerType !== 'GPS') audioQueue.length = 0;

      // Offline media resolution: prefer cached blob when offline
      const request = ++playRequest;
      const language = useLanguageStore.getState().currentLang;
      const source0 = poi.audios?.find(a => a.languageCode === language);
      let resolvedAudioUrl = source0?.audioUrl;
      if (source0?.audioUrl && !navigator.onLine && typeof caches !== 'undefined') {
        try {
          const basename = source0.audioUrl.split('/').pop();
          if (basename) {
            const cacheNames = await caches.keys();
            for (const name of cacheNames) {
              const cache = await caches.open(name);
              const requests = await cache.keys();
              const match = requests.find((r) => r.url === source0.audioUrl);
              if (match) {
                const resp = await cache.match(match);
                if (resp) {
                  const blob = await resp.blob();
                  // A zero-byte cached entry cannot be played and makes Chromium fail with a range error.
                  if (blob.size > 0) {
                    resolvedAudioUrl = URL.createObjectURL(blob);
                    break;
                  }
                }
              }
            }
            // IndexedDB fallback
            if (resolvedAudioUrl === source0.audioUrl) {
              const keys = await offlineDb.getAllPackages().catch(() => []);
              for (const pkg of keys) {
                if (pkg.languageCode !== language) continue;
                const blob = await offlineDb.getFile(pkg.id, basename).catch(() => null);
                if (blob && blob.size > 0) { resolvedAudioUrl = URL.createObjectURL(blob); break; }
              }
            }
          }
        } catch { /* ignore */ }
      }

      if (request !== playRequest || language !== useLanguageStore.getState().currentLang) {
        if (resolvedAudioUrl?.startsWith('blob:')) URL.revokeObjectURL(resolvedAudioUrl);
        return;
      }
      release();
      const source = source0;
      const mode: 'PRERECORDED' | 'TTS' = source ? 'PRERECORDED' : 'TTS';

      activeSession = {
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        userId: useAuthStore.getState().user?.userId,
        poi,
        trigger: triggerType,
        mode,
        start: new Date(),
        qrCode,
        lastSent: 0,
        finished: false,
        elapsedMs: 0,
        playingSince: null,
      };

      set({
        currentPoi: poi, isPlaying: false, error: null, currentTime: 0, progress: 0,
        duration: source?.durationSeconds ?? 0, audioMode: mode,
      });
      setMediaMetadata(poi);
      if (!source) {
        startSpeech(poi);
        return;
      }
      const player = new Audio(resolvedAudioUrl ?? source.audioUrl);
      audio = player;
      const current = generation;
      player.playbackRate = get().playbackRate;
      function updateProgress() {
        if (audio !== player || !Number.isFinite(player.duration) || player.duration <= 0) return;
        set({ currentTime: player.currentTime, duration: player.duration,
          progress: Math.min(100, 100 * player.currentTime / player.duration) });
        updateMediaPosition();
      }
      player.addEventListener('loadedmetadata', updateProgress);
      player.addEventListener('timeupdate', updateProgress);
      player.addEventListener('seeked', updateMediaPosition);
      player.addEventListener('playing', () => {
        if (audio !== player) return;
        markStarted(poi);
        setMediaPlaybackState('playing');
        updateMediaPosition();
      });
      // OS interruption (call, headset unplug, audio-focus loss) pauses the element.
      player.addEventListener('pause', () => {
        if (audio !== player || player.ended) return;
        pauseProgress();
        flushPlayback();
        set({ isPlaying: false });
        setMediaPlaybackState('paused');
      });
      player.addEventListener('ended', () => {
        if (audio === player) {
          flushPlayback(true);
          setMediaPlaybackState('paused');
          set({ isPlaying: false, progress: 100, currentTime: player.currentTime });
          // process queued GPS items (TTL 60s)
          const now = Date.now();
          while (audioQueue.length > 0 && now - audioQueue[0].enqueuedAt > 60000) audioQueue.shift();
          const next = audioQueue.shift();
          if (next) {
            setTimeout(() => get().playPoi(next.poi, false, 'GPS'), 0);
          }
        }
      });
      function fallbackToSpeech() {
        if (audio !== player || !activeSession) return;
        const session = activeSession;
        release();
        activeSession = { ...session, mode: 'TTS', id: session.id + '-tts', start: new Date(),
          lastSent: 0, elapsedMs: 0, playingSince: null, finished: false };
        startSpeech(poi);
      }
      player.addEventListener('error', fallbackToSpeech);
      void player.play().catch((failure: unknown) => {
        if (generation !== current || audio !== player) return;
        if (failure instanceof DOMException && failure.name === 'NotAllowedError') {
          set({ isPlaying: false, error: 'Bấm Phát để cho phép trình duyệt mở âm thanh.' });
        } else if (player.error) {
          fallbackToSpeech();
        } else {
          set({ isPlaying: false, error: 'Không phát được âm thanh. Vui lòng thử lại.' });
        }
      });
    },

    pause: () => {
      audio?.pause();
      if (speech) {
        updateSpeechProgress?.();
        pauseProgress();
        flushPlayback();
        speechPaused = true;
        window.speechSynthesis.pause();
      }
      setMediaPlaybackState('paused');
      set({ isPlaying: false });
    },
    resume: () => {
      const { currentPoi, progress } = get();
      if (currentPoi && progress >= 100) {
        get().playPoi(currentPoi, true);
        return;
      }
      speechPaused = false;
      const player = audio;
      if (player) {
        void player.play().catch(() => {
          if (audio === player) set({ isPlaying: false, error: 'Không thể tiếp tục phát âm thanh.' });
        });
      } else if (speech) {
        window.speechSynthesis.resume();
        trackProgress();
        setMediaPlaybackState('playing');
        set({ isPlaying: true });
      } else {
        const poi = get().currentPoi;
        if (poi) get().playPoi(poi, true);
      }
    },
    stop: () => {
      ++playRequest;
      audioQueue.length = 0;
      release();
      setMediaPlaybackState('none');
      set({ isPlaying: false, currentPoi: null, currentTime: 0, duration: 0, progress: 0, error: null });
    },
    seek: (seconds) => {
      if (audio && Number.isFinite(seconds) && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.max(0, Math.min(seconds, audio.duration));
        updateMediaPosition();
      }
    },
    setPlaybackRate: (rate) => {
      if (audio) audio.playbackRate = rate;
      set({ playbackRate: rate });
    },
  };

  // Lock-screen / headset controls (FR-NAR-09). Register once per store instance.
  const session = mediaSession();
  if (session) {
    const media: MediaSession = session!;
    const register = (action: MediaSessionAction, handler: MediaSessionActionHandler) => {
      try { media.setActionHandler(action, handler); } catch { /* unsupported action */ }
    };
    register('play', () => get().resume());
    register('pause', () => get().pause());
    register('stop', () => get().stop());
    register('seekbackward', (details) => get().seek(get().currentTime - (details.seekOffset ?? 10)));
    register('seekforward', (details) => get().seek(get().currentTime + (details.seekOffset ?? 10)));
    register('seekto', (details) => {
      if (details.seekTime != null) get().seek(details.seekTime);
    });
  }

  // Language switch invalidates the loaded POI data/audio; stop stale playback.
  useLanguageStore.subscribe((state, previous) => {
    if (state.currentLang !== previous.currentLang && get().currentPoi) {
      get().stop();
    }
  });
});
