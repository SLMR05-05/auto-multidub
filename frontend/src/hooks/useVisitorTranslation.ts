'use client';

import { useEffect, useMemo } from 'react';
import { visitorTranslator } from '@/i18n/visitor';
import { useLanguageStore } from '@/stores/languageStore';

export function useVisitorTranslation() {
  const language = useLanguageStore((state) => state.currentLang);
  return useMemo(() => visitorTranslator(language), [language]);
}

export function useVisitorDocumentLanguage() {
  const language = useLanguageStore((state) => state.currentLang);
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = language;
    return () => { root.lang = previous; };
  }, [language]);
}
