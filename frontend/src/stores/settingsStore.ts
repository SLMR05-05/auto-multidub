import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type GpsMode = 'SAVER' | 'BALANCED' | 'ACCURATE';

interface SettingsState {
  ttsSpeed: number;
  gpsMode: GpsMode;
  radiusMultiplier: number;
  autoPlay: boolean;
  wifiOnly: boolean;
  analyticsConsent: boolean;
  language: string;
  setTtsSpeed: (v: number) => void;
  setGpsMode: (v: GpsMode) => void;
  setRadiusMultiplier: (v: number) => void;
  setAutoPlay: (v: boolean) => void;
  setWifiOnly: (v: boolean) => void;
  setAnalyticsConsent: (v: boolean) => void;
  setLanguage: (v: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ttsSpeed: 1.0,
      gpsMode: 'BALANCED',
      radiusMultiplier: 1.0,
      autoPlay: true,
      wifiOnly: true,
      analyticsConsent: true,
      language: 'vi',
      setTtsSpeed: (v) => set({ ttsSpeed: v }),
      setGpsMode: (v) => set({ gpsMode: v }),
      setRadiusMultiplier: (v) => set({ radiusMultiplier: v }),
      setAutoPlay: (v) => set({ autoPlay: v }),
      setWifiOnly: (v) => set({ wifiOnly: v }),
      setAnalyticsConsent: (v) => set({ analyticsConsent: v }),
      setLanguage: (v) => set({ language: v }),
    }),
    { name: 'seminar.visitor.settings', skipHydration: true },
  ),
);