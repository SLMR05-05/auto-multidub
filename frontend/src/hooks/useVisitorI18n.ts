import { useCallback } from 'react';
import { useLanguageStore } from '@/stores/languageStore';
import { resolveVisitorLang, translateVisitor, type VisitorKey } from '@/lib/i18n';

export function useVisitorI18n() {
  const currentLang = useLanguageStore((state) => state.currentLang);
  const lang = resolveVisitorLang(currentLang);
  const t = useCallback(
    (key: VisitorKey, vars?: Record<string, string | number>) => translateVisitor(currentLang, key, vars),
    [currentLang],
  );
  return { lang, t };
}
