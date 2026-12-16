'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLanguageStore } from '@/stores/languageStore';
import { getVisitorCatalog, type VisitorCatalog } from '@/services/visitorCatalog';
import type { Tour } from '@/types';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';

type VisitorTour = Omit<Tour, 'estimatedMinutes'> & { coverImageUrl?: string; estimatedMinutes?: number };

type CatalogResult = { language: string } & (
  | { status: 'ready'; catalog: VisitorCatalog }
  | { status: 'error' }
);

const CatalogContext = createContext<CatalogResult | null>(null);

export function VisitorCatalogProvider({ children }: { children: ReactNode }) {
  const language = useLanguageStore((state) => state.currentLang);
  const [result, setResult] = useState<CatalogResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getVisitorCatalog(language, controller.signal)
      .then((catalog) => {
        if (!controller.signal.aborted) setResult({ language, status: 'ready', catalog });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ language, status: 'error' });
      });
    return () => controller.abort();
  }, [language]);

  return (
    <CatalogContext.Provider value={result?.language === language ? result : null}>
      {children}
    </CatalogContext.Provider>
  );
}

export function VisitorCatalogContent({ children }: { children: (catalog: VisitorCatalog) => ReactNode }) {
  const result = useContext(CatalogContext);
  const { t } = useVisitorI18n();
  if (!result) return <p role="status" className="p-6">{t('visitorLoading')}</p>;
  if (result.status === 'error') {
    return <p role="alert" className="p-6">{t('visitorError')}</p>;
  }
  return <>{children(result.catalog)}</>;
}
