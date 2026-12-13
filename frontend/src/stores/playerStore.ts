'use client';

import { create } from 'zustand';
import { useLanguageStore } from '@/stores/languageStore';
import { useSettingsStore } from '@/stores/settingsStore';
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
  id: string;
  deviceId: string;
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
          deviceId: log.deviceId,
          progress: true,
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const result = await response.json();
    if (!result.accepted && !result.duplicates) throw new Error('Playback log rejected');
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('seminar.playback');
      channel.postMessage('saved');
      channel.close();
    }
    return true;
  } catch (error) {
    console.warn('Không lưu được nhật ký phát.', error);
    return false;
  }
}

// The offline archive uses audio/{poiId}/audio.{format}. Never match a numeric
// URL suffix across caches: it can refer to a photo, another POI or an API response.
async function offlineAudio(poi: Poi): Promise<Blob | undefined> {
  const source = poi.audios?.[0];
  if (!source || navigator.onLine) return;
  try {
    const path = `audio/${poi.id}/audio.${source.format || 'mp3'}`;
    for (const pkg of await offlineDb.getAllPackages()) {
      if (pkg.languageCode !== source.languageCode || !pkg.files?.includes(path)) continue;
      const file = await offlineDb.getFile(pkg.id, path);
      if (file) return file;
    }
  } catch { /* The original media URL can still be cached by the service worker. */ }
}

// Voices may arrive asynchronously on the first visit.
async function findVoice(locale: string) {
  const synth = window.speechSynthesis;
  const normalize = (tag: string) => tag.replaceAll('_', '-').toLowerCase();
  const target = normalize(locale);
  function match() {
    const voices = synth.getVoices();
    return voices.find(v => normalize(v.lang) === target)
      ?? voices.find(v => normalize(v.lang).split('-')[0] === target.split('-')[0]);
  }
  const voice = match();
  if (voice) return voice;
  return new Promise<SpeechSynthesisVoice | undefined>(resolve => {
    function finish() {
      window.clearTimeout(timeout);
      synth.removeEventListener('voiceschanged', changed);
      resolve(match());
    }
    function changed() { if (match()) finish(); }
    const timeout = window.setTimeout(finish, 1500);
    synth.addEventListener('voiceschanged', changed);
  });
}

interface PlayerState {
  currentPoi: Poi | null;
  isPlaying: boolean;
  audioMode: AudioMode;
  progress: number;
  currentTime: number;
  duration: number;
  error: string | null;
  autoPlayEnabled: boolean;
  cooldowns: Record<number, number>;

  playPoi: (poi: Poi, manual?: boolean, trigger?: 'MANUAL' | 'GPS' | 'QR', qrCode?: string) => void;
  preparePoi: (poi: Poi) => void;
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
  let speechOffset = 0;
  let speechPaused = false;
  let generation = 0;
  let selection = 0;
  let objectUrl: string | null = null;
  const audioQueue: { poi: Poi; priority: number; enqueuedAt: number }[] = [];

  let activeSession: {
    poi: Poi;
    trigger: 'MANUAL' | 'GPS' | 'QR';
    mode: 'PRERECORDED' | 'TTS';
    start: Date;
    qrCode?: string;
    id: string;
    deviceId: string;
    elapsedMs: number;
    runningSince?: number;
    sentSeconds: number;
    finished: boolean;
  } | null = null;
  let progressTimer: number | undefined;

  // Count time actually playing, excluding pauses, buffering and seeks.
  function startClock() {
    if (!activeSession || activeSession.finished || activeSession.runningSince !== undefined) return;
    activeSession.runningSince = performance.now();
    progressTimer = window.setInterval(() => reportProgress(false), 500);
  }

  function stopClock() {
    if (progressTimer !== undefined) window.clearInterval(progressTimer);
    progressTimer = undefined;
    if (activeSession?.runningSince !== undefined) {
      activeSession.elapsedMs += performance.now() - activeSession.runningSince;
      activeSession.runningSince = undefined;
    }
  }

  function reportProgress(force: boolean, completed = false) {
    const session = activeSession;
    if (!session || session.finished) return;
    const running = session.runningSince === undefined ? 0 : performance.now() - session.runningSince;
    const seconds = Math.floor((session.elapsedMs + running) / 1000);
    if (!completed && (seconds < 2 || seconds <= session.sentSeconds)) return;
    if (!force && session.sentSeconds > 0 && seconds < session.sentSeconds + 3) return;
    const previous = session.sentSeconds;
    session.sentSeconds = seconds;
    session.finished = completed;
    const translation = session.poi.translations?.[0];
    const lang = session.mode === 'PRERECORDED'
      ? session.poi.audios?.[0]?.languageCode ?? translation?.languageCode ?? 'vi'
      : translation?.languageCode ?? 'vi';

    void reportPlayback({
      id: session.id,
      deviceId: session.deviceId,
      poiId: session.poi.id,
      triggerType: session.trigger,
      audioMode: session.mode,
      languageCode: lang,
      qrCode: session.qrCode,
      startTime: session.start,
      listenedSeconds: seconds,
      completed,
    }).then((saved) => {
      if (!saved && session.sentSeconds === seconds) session.sentSeconds = previous;
    });
  }

  function flushPlayback(completed = false) {
    stopClock();
    reportProgress(true, completed);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => reportProgress(true));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) reportProgress(true);
    });
  }

  function releaseAudio() {
    generation += 1;
    if (audio) {
      const previous = audio;
      audio = null;
      previous.pause();
      previous.removeAttribute('src');
      previous.load();
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  }

  function release() {
    flushPlayback(false);
    activeSession = null;
    releaseAudio();
    if (speech) {
      speech = null;
      window.speechSynthesis.cancel();
    }
  }

  function markStarted(poi: Poi) {
    startClock();
    set((state) => {
      const cooldowns = { ...state.cooldowns, [poi.id]: Date.now() };
      try { localStorage.setItem('seminar.cooldowns', JSON.stringify(cooldowns)); } catch { /* ignore */ }
      return { isPlaying: true, error: null, cooldowns };
    });
  }

  function applyRate(player: HTMLAudioElement) {
    const rate = useSettingsStore.getState().ttsSpeed;
    player.defaultPlaybackRate = rate;
    player.playbackRate = rate;
    player.preservesPitch = true;
  }

  async function startSpeech(poi: Poi, offset = 0) {
    const session = activeSession;
    const { currentLang, languages } = useLanguageStore.getState();
    const translation = poi.translations?.find(item => item.languageCode === currentLang);
    const locale = languages.find(item => item.code === currentLang)?.localeTts || currentLang;
    set({ audioMode: 'TTS', currentTime: 0, duration: 0, progress: offset ? get().progress : 0 });
    if (!translation) {
      set({ isPlaying: false, error: 'Chưa có bản thuyết minh cho ngôn ngữ này.' });
      return;
    }
    const text = translation.narrationScript.trim();
    if (!text || !('speechSynthesis' in window)) {
      set({ isPlaying: false, error: 'Điểm này chưa có nội dung âm thanh khả dụng.' });
      return;
    }
    const selectedVoice = await findVoice(locale);
    if (!session || activeSession !== session || currentLang !== useLanguageStore.getState().currentLang) return;
    if (!selectedVoice) {
      set({ isPlaying: false, error: 'Thiết bị chưa có giọng đọc cho ngôn ngữ này. Hãy cài thêm giọng đọc hoặc chọn ngôn ngữ khác.' });
      return;
    }
    const voice = new SpeechSynthesisUtterance(text.slice(offset));
    voice.lang = selectedVoice.lang;
    voice.voice = selectedVoice;
    voice.rate = useSettingsStore.getState().ttsSpeed;
    speech = voice;
    speechOffset = offset;
    speechPaused = false;
    voice.onboundary = event => {
      if (speech === voice && event.charIndex >= 0 && event.charIndex < voice.text.length) {
        speechOffset = offset + event.charIndex;
        set({ progress: 100 * speechOffset / text.length });
      }
    };
    voice.onstart = () => {
      if (speech !== voice || speechPaused || !activeSession) return;
      markStarted(poi);
    };
    voice.onend = () => {
      if (speech !== voice) return;
      flushPlayback(true);
      speech = null;
      set({ isPlaying: false, progress: 100 });
      playNext();
    };
    voice.onerror = () => {
      if (speech !== voice) return;
      flushPlayback(false);
      speech = null;
      set({ isPlaying: false, error: 'Trình duyệt không thể đọc bài thuyết minh.' });
    };
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    window.speechSynthesis.speak(voice);
  }

  function playNext() {
    const now = Date.now();
    while (audioQueue.length > 0 && now - audioQueue[0].enqueuedAt > 60000) audioQueue.shift();
    const next = audioQueue.shift();
    const request = selection;
    if (next) {
      setTimeout(() => {
        if (request === selection) get().playPoi(next.poi, false, 'GPS');
      }, 0);
    }
  }

  // Web Speech applies speed changes to new utterances only.
  function restartSpeech() {
    if (!speech || !activeSession) return;
    stopClock();
    speech = null;
    window.speechSynthesis.cancel();
    startSpeech(activeSession.poi, speechOffset);
  }

  return {
    currentPoi: null,
    isPlaying: false,
    audioMode: 'PRERECORDED',
    progress: 0,
    currentTime: 0,
    duration: 0,
    error: null,
    autoPlayEnabled: true,
    cooldowns: (typeof window !== 'undefined' ? (() => { try { return JSON.parse(localStorage.getItem('seminar.cooldowns') || '{}'); } catch { return {}; } })() : {}),

    isCooldown: (poiId) => {
      const lastPlayed = get().cooldowns[poiId];
      return lastPlayed != null && Date.now() - lastPlayed < 30 * 60 * 1000;
    },

    preparePoi: (poi) => {
      get().stop();
      const source = poi.audios?.[0];
      set({ currentPoi: poi, audioMode: source ? 'PRERECORDED' : 'TTS', duration: source?.durationSeconds ?? 0 });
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

      const request = ++selection;
      const offlineFile = await offlineAudio(poi);
      if (request !== selection) return;

      release();
      const source = poi.audios?.[0];
      const mode: 'PRERECORDED' | 'TTS' = source ? 'PRERECORDED' : 'TTS';

      activeSession = {
        poi,
        trigger: triggerType,
        mode,
        start: new Date(),
        qrCode,
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        deviceId: getDeviceId(),
        elapsedMs: 0,
        sentSeconds: 0,
        finished: false,
      };

      set({
        currentPoi: poi, isPlaying: false, error: null, currentTime: 0, progress: 0,
        duration: source?.durationSeconds ?? 0, audioMode: mode,
      });
      if (!source) {
        startSpeech(poi);
        return;
      }
      if (offlineFile) objectUrl = URL.createObjectURL(offlineFile);
      const player = new Audio(objectUrl ?? source.audioUrl);
      audio = player;
      const current = generation;
      applyRate(player);
      function updateProgress() {
        if (audio !== player || !Number.isFinite(player.duration) || player.duration <= 0) return;
        set({ currentTime: player.currentTime, duration: player.duration,
          progress: Math.min(100, 100 * player.currentTime / player.duration) });
      }
      player.addEventListener('loadedmetadata', updateProgress);
      player.addEventListener('timeupdate', updateProgress);
      player.addEventListener('playing', () => { if (audio === player) markStarted(poi); });
      for (const event of ['pause', 'waiting', 'seeking']) {
        player.addEventListener(event, () => { if (audio === player) stopClock(); });
      }
      player.addEventListener('seeked', () => {
        if (audio === player && !player.paused && !player.ended) startClock();
      });
      player.addEventListener('ended', () => {
        if (audio === player) {
          flushPlayback(true);
          set({ isPlaying: false });
          playNext();
        }
      });
      function fallbackToSpeech() {
        if (audio !== player || !activeSession) return;
        // Only detach the failed audio element. Keep the POI, trigger and QR session.
        stopClock();
        releaseAudio();
        activeSession.mode = 'TTS';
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
      flushPlayback();
      audio?.pause();
      if (speech) {
        speechPaused = true;
        window.speechSynthesis.pause();
      }
      set({ isPlaying: false });
    },
    resume: () => {
      if (activeSession?.finished) {
        void get().playPoi(activeSession.poi, true);
        return;
      }
      const player = audio;
      if (player) {
        void player.play().catch(() => {
          if (audio === player) set({ isPlaying: false, error: 'Không thể tiếp tục phát âm thanh.' });
        });
      } else if (speech) {
        if (speech.rate !== useSettingsStore.getState().ttsSpeed) {
          restartSpeech();
          return;
        }
        speechPaused = false;
        startClock();
        window.speechSynthesis.resume();
        set({ isPlaying: true });
      } else {
        const poi = get().currentPoi;
        if (poi) get().playPoi(poi, true);
      }
    },
    stop: () => {
      selection += 1;
      audioQueue.length = 0;
      release();
      set({ isPlaying: false, currentPoi: null, currentTime: 0, duration: 0, progress: 0, error: null });
    },
    seek: (seconds) => {
      if (audio && Number.isFinite(seconds) && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.max(0, Math.min(seconds, audio.duration));
      }
    },
    setPlaybackRate: (rate) => {
      const settings = useSettingsStore.getState();
      if (!Number.isFinite(rate) || rate < 0.8 || rate > 1.5 || settings.ttsSpeed === rate) return;
      settings.setTtsSpeed(rate);
      if (audio) applyRate(audio);
      if (speech && !speechPaused) restartSpeech();
    },
    toggleAutoPlay: () => set((state) => ({ autoPlayEnabled: !state.autoPlayEnabled })),
  };
});
