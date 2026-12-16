import { create } from 'zustand';
import { Language } from '@/types';
import { listPublicLanguages } from '@/services/cmsLanguages';
import { VISITOR_LOCALE_META } from '@/lib/i18n';

const DEFAULT_LANGUAGE_ORDER = ['vi', 'en', 'zh-CN', 'th', 'hi', 'ko', 'ja'] as const;
const DEFAULT_LOCALE_TTS: Record<string, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  'zh-CN': 'zh-CN',
  th: 'th-TH',
  hi: 'hi-IN',
  ko: 'ko-KR',
  ja: 'ja-JP',
};

// Keep a built-in list so language selectors stay usable before/without the API.
export const DEFAULT_VISITOR_LANGUAGES: Language[] = DEFAULT_LANGUAGE_ORDER.map((code, index) => {
  const meta = VISITOR_LOCALE_META[code];
  return {
    id: index + 1,
    code,
    name: meta.name,
    nativeName: meta.nativeName,
    localeTts: DEFAULT_LOCALE_TTS[code],
    isActive: true,
    isDefault: code === 'vi',
    orderIndex: index + 1,
  };
});

interface LanguageState {
  currentLang: string;
  languages: Language[];
  setLanguage: (code: string) => void;
  getActiveLanguages: () => Language[];
  loadLanguages: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  currentLang: 'vi',
  languages: DEFAULT_VISITOR_LANGUAGES,
  loadLanguages: async () => {
    try {
      const rawLanguages = await listPublicLanguages();
      const languages = rawLanguages.map((item) => {
        const meta = VISITOR_LOCALE_META[item.code];
        return meta ? { ...item, name: meta.name, nativeName: meta.nativeName } : item;
      });
      if (languages.length === 0) return;
      set({ languages });
      const current = get().currentLang;
      if (!languages.some((l) => l.code === current && l.isActive)) {
        const fallback = languages.find((l) => l.code === 'vi' && l.isActive)
          ?? languages.find((l) => l.code === 'en' && l.isActive)
          ?? languages.find((l) => l.isActive);
        if (fallback) {
          set({ currentLang: fallback.code });
          if (typeof window !== 'undefined') localStorage.setItem('seminar.visitor.lang', fallback.code);
        }
      }
    } catch {
      // Keep the built-in language list so the UI stays usable if the endpoint is unavailable.
    }
  },

  setLanguage: (code: string) => {
    const found = get().languages.find((l) => l.code === code && l.isActive);
    if (found) {
      set({ currentLang: code });
      if (typeof window !== 'undefined') localStorage.setItem('seminar.visitor.lang', code);
    }
  },

  getActiveLanguages: () => {
    const active = get().languages.filter((l) => l.isActive);
    return active.length > 0 ? active : DEFAULT_VISITOR_LANGUAGES;
  },
}));