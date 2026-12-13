'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePlayerStore } from '@/stores/playerStore';
import { useLanguageStore } from '@/stores/languageStore';
import { getVisitorCatalog, type VisitorCatalog } from '@/services/visitorCatalog';

type CatalogResult = { language: string } & (
  | { status: 'ready'; catalog: VisitorCatalog }
  | { status: 'error' }
);

const CatalogContext = createContext<CatalogResult | null>(null);

export function VisitorCatalogProvider({ children }: { children: ReactNode }) {
  const language = useLanguageStore((state) => state.currentLang);
  const lastLanguage = useRef(language);
  const switching = useRef<{ id: number; playing: boolean } | null>(null);
  const [result, setResult] = useState<CatalogResult | null>(null);

  useEffect(() => {
    if (lastLanguage.current !== language) {
      lastLanguage.current = language;
      const player = usePlayerStore.getState();
      if (player.currentPoi) switching.current = { id: player.currentPoi.id, playing: player.isPlaying };
      player.stop();
    }
    const controller = new AbortController();
    getVisitorCatalog(language, controller.signal)
      .then((catalog) => {
        if (controller.signal.aborted || useLanguageStore.getState().currentLang !== language) return;
        setResult({ language, status: 'ready', catalog });
        const previous = switching.current;
        switching.current = null;
        const player = usePlayerStore.getState();
        if (!previous || player.currentPoi) return;
        const localized = catalog.pois.find(poi => poi.id === previous.id);
        if (!localized) return;
        if (previous.playing) player.playPoi(localized, true);
        else player.preparePoi(localized);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        switching.current = null;
        setResult({ language, status: 'error' });
      });
    return () => controller.abort();
  }, [language]);

  return (
    <CatalogContext.Provider value={result?.language === language ? result : null}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalogPoiName(id?: number) {
  const result = useContext(CatalogContext);
  return result?.status === 'ready' ? result.catalog.pois.find((poi) => poi.id === id)?.name : undefined;
}

export function VisitorCatalogContent({ children }: { children: (catalog: VisitorCatalog) => ReactNode }) {
  const t = useVisitorTranslation();
  const result = useContext(CatalogContext);
  if (!result) return <p role="status" className="p-6">{t("Đang tải dữ liệu tham quan…")}</p>;
  if (result.status === 'error') {
    return <p role="alert" className="p-6">{t("Không tải được dữ liệu tham quan. Kiểm tra kết nối và tải lại trang.")}</p>;
  }
  return <>{children(result.catalog)}</>;
}
