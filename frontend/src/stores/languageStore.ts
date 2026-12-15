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
      const saved = localStorage.getItem('seminar.visitor.lang');
      if (saved) set({ currentLang: saved });
    } catch { /* Storage is optional. */ }
    try {
      const languages = await listPublicLanguages();
      const current = get().currentLang;
      const active = languages.filter(l => l.isActive);
      const selected = active.find(l => l.code === current) ?? active.find(l => l.code === 'vi') ?? active.find(l => l.isDefault) ?? active[0];
      set({ languages, currentLang: selected?.code ?? get().currentLang });
    } catch {
      // Keep the UI usable even if the language endpoint is unavailable.
    }
  },

  setLanguage: (code: string) => {
    const found = get().languages.find((l) => l.code === code && l.isActive);
    if (found) {
      set({ currentLang: code });
      try { localStorage.setItem('seminar.visitor.lang', code); } catch { /* private mode */ }
    }
  },

  getActiveLanguages: () => {
    return get().languages.filter((l) => l.isActive);
  },
}));