'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useFavoriteStore } from '@/stores/favoriteStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useLanguageStore } from '@/stores/languageStore';

export default function AuthHydrator() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const status = useAuthStore((s) => s.status);
  const hydrateFavorites = useFavoriteStore((s) => s.hydrate);
  useEffect(() => {
    void useSettingsStore.persist.rehydrate();
    const savedLanguage = localStorage.getItem('seminar.visitor.lang');
    if (savedLanguage) useLanguageStore.setState({ currentLang: savedLanguage });
    void useLanguageStore.getState().loadLanguages();
  }, []);
  useEffect(() => {
    if (status === 'idle') void hydrate();
  }, [status, hydrate]);
  useEffect(() => {
    void hydrateFavorites();
  }, [status, hydrateFavorites]);
  return null;
}