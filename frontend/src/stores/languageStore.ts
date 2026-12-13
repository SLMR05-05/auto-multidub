import { create } from 'zustand';
import { Language } from '@/types';
import { listPublicLanguages } from '@/services/cmsLanguages';

interface LanguageState {
  currentLang: string;
  languages: Language[];
  setLanguage: (code: string) => void;
  getActiveLanguages: () => Language[];
  loadLanguages: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  currentLang: 'vi',
  languages: [],
  loadLanguages: async () => {
    try {
      const languages = await listPublicLanguages();
      set({ languages });
      const current = get().currentLang;
      if (!languages.some((l) => l.code === current && l.isActive)) {
        const fallback = languages.find((l) => l.code === 'en' && l.isActive) ?? languages.find((l) => l.isActive);
        if (fallback) get().setLanguage(fallback.code);
      }
    } catch {
      // Keep the UI usable even if the language endpoint is unavailable.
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
    return get().languages.filter((l) => l.isActive);
  },
}));

if (typeof window !== 'undefined') {
  // Keep the initial server and browser snapshots identical for hydration.
  const saved = localStorage.getItem('seminar.visitor.lang');
  if (saved) useLanguageStore.setState({ currentLang: saved });
  void useLanguageStore.getState().loadLanguages();
}