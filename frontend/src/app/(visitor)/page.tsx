'use client';

import { useState } from 'react';
import MapView from '@/components/visitor/MapView';
import { VisitorCatalogContent } from '@/components/visitor/VisitorCatalog';
import type { VisitorCatalog } from '@/services/visitorCatalog';
import { Poi } from '@/types';
import { usePlayerStore } from '@/stores/playerStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useFavoriteStore } from '@/stores/favoriteStore';
import { DEFAULT_VISITOR_LANGUAGES, useLanguageStore } from '@/stores/languageStore';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';
import {
  Radio,
  Volume2,
  Search,
  MapPin,
  ChevronRight,
  Heart,
  Compass,
  Info,
  Settings,
  Navigation,
  Globe,
  Check,
} from 'lucide-react';
import Link from 'next/link';

const PLACEHOLDER = '/images/poi-placeholder.svg';

export default function VisitorHomePage() {
  return <VisitorCatalogContent>{(catalog) => <VisitorHomePageContent {...catalog} />}</VisitorCatalogContent>;
}

function VisitorHomePageContent({ pois, wards }: VisitorCatalog) {
  const { t } = useVisitorI18n();
  const { currentLang, languages, setLanguage } = useLanguageStore();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [selectedWard, setSelectedWard] = useState<number | 'ALL'>('ALL');

  const { playPoi } = usePlayerStore();
  const autoPlayEnabled = useSettingsStore((s) => s.autoPlay);
  const toggleAutoPlay = useSettingsStore((s) => s.setAutoPlay);
  const { isFavorite, toggleFavorite } = useFavoriteStore();

  const handleSelectPoi = (poi: Poi) => setSelectedId(poi.id);
  const handlePlayPoi = (poi: Poi) => playPoi(poi, true);

  const filteredPois = pois.filter((poi) => {
    const matchSearch = poi.name.toLowerCase().includes(search.toLowerCase());
    const matchWard = selectedWard === 'ALL' || poi.wardId === selectedWard;
    return matchSearch && matchWard;
  });

  const selectedPoi = filteredPois.find((poi) => poi.id === selectedId) ?? filteredPois[0] ?? null;
  const activeLangs = languages.filter((l) => l.isActive);
  const langOptions = activeLangs.length > 0 ? activeLangs : DEFAULT_VISITOR_LANGUAGES;

  return (
    <div className="relative flex min-h-[calc(100dvh-3.5rem)] flex-col md:min-h-[calc(100dvh-4rem)] md:flex-row">
      <h1 className="sr-only">{t('homeTitleSr')}</h1>
      <header className="relative z-30 flex shrink-0 items-center justify-between gap-2 bg-[#12231e] px-3.5 py-2.5 md:hidden">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">{t('homeDistrict')}</p>
          <p className="flex min-w-0 items-center gap-1.5 text-[15px] font-extrabold text-white">
            <Compass className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span className="truncate">Auto-Narration</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 py-1 pl-2.5 pr-1.5">
            <Radio className={`h-3.5 w-3.5 ${autoPlayEnabled ? 'text-emerald-400' : 'text-white/40'}`} aria-hidden="true" />
            <span className="text-[11px] font-semibold text-white/80">{t('homeAuto')}</span>
            <button
              onClick={() => toggleAutoPlay(!autoPlayEnabled)}
              role="switch"
              aria-checked={autoPlayEnabled}
              aria-label={autoPlayEnabled ? t('homeAutoOffAria') : t('homeAutoOnAria')}
              title={t('homeAutoTitle')}
              className={`relative h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors ${
                autoPlayEnabled ? 'bg-emerald-600' : 'bg-white/20'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow-md transition-transform ${autoPlayEnabled ? 'translate-x-4' : 'translate-x-0'}`}
                aria-hidden="true"
              />
            </button>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((open) => !open)}
              aria-haspopup="listbox"
              aria-expanded={langMenuOpen}
              aria-label={t('langButtonAria')}
              title={t('langButtonTitle')}
              className="flex h-10 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 text-[11px] font-bold uppercase tracking-wide text-white/80"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{currentLang}</span>
            </button>
            {langMenuOpen && (
              <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lift">
                <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {t('langMenuTitle')}
                </p>
                {langOptions.map((lang) => (
                  <button
                    type="button"
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setLangMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50 ${
                      currentLang === lang.code ? 'bg-emerald-50/70 font-bold text-emerald-800' : 'text-slate-700'
                    }`}
                  >
                    <span>{lang.nativeName}</span>
                    {currentLang === lang.code && <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link
            href="/settings"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/5 text-white/75"
            aria-label={t('homeSettingsAria')}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <aside className="z-20 hidden h-[calc(100vh-4rem)] w-96 shrink-0 flex-col overflow-hidden border-r border-white/10 bg-[#12231e] text-white shadow-xl md:flex xl:w-[420px]">
        <div className="space-y-3 border-b border-white/10 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">{t('homeKicker')}</p>
              <p className="mt-1 font-display text-[26px] font-semibold leading-tight text-white">{t('homeTitle')}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-white/55">{t('homeSubtitle')}</p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
              <Radio className={`h-3 w-3 ${autoPlayEnabled ? 'text-emerald-400' : 'text-white/40'}`} aria-hidden="true" />
              <span className="text-[11px] font-semibold text-white/70">GPS</span>
              <button
                onClick={() => toggleAutoPlay(!autoPlayEnabled)}
                role="switch"
                aria-checked={autoPlayEnabled}
                aria-label={autoPlayEnabled ? t('homeGpsAutoOff') : t('homeGpsAutoOn')}
                className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                  autoPlayEnabled ? 'justify-end bg-emerald-500' : 'justify-start bg-white/20'
                }`}
              >
                <span className="h-3 w-3 rounded-full bg-white shadow-sm" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative">
            <label htmlFor="visitor-search" className="sr-only">{t('homeSearchLabel')}</label>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input
              id="visitor-search"
              type="text"
              name="search"
              autoComplete="off"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('homeSearchPlaceholder')}
              className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pl-9 pr-3 text-[13px] text-white outline-none transition-colors placeholder:text-white/35 hover:border-white/25 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
            />
          </div>

          <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[12px]">
            <button
              onClick={() => setSelectedWard('ALL')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
                selectedWard === 'ALL' ? 'bg-emerald-600 text-white' : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              {t('homeAll', { n: pois.length })}
            </button>
            {wards.map((w) => (
              <button
                key={w.id}
                onClick={() => setSelectedWard(w.id)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
                  selectedWard === w.id ? 'bg-emerald-600 text-white' : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                {t('commonWardPrefix', { name: w.name })}
              </button>
            ))}
          </div>
        </div>

        {selectedPoi && (
          <div className="border-b border-white/10 bg-white/[0.035] p-4">
            <div className="flex items-start gap-3">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <img
                  src={selectedPoi.images?.[0]?.imageUrl || PLACEHOLDER}
                  alt={selectedPoi.name}
                  width="80"
                  height="80"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <button
                  onClick={() => toggleFavorite(selectedPoi.id)}
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-[#0d1f1a]/70 text-white backdrop-blur-sm transition-colors hover:text-rose-300"
                  title={t('homeFav')}
                  aria-label={isFavorite(selectedPoi.id) ? t('homeUnfav') : t('homeAddFav')}
                >
                  <Heart className={`h-3.5 w-3.5 ${isFavorite(selectedPoi.id) ? 'fill-rose-400 text-rose-400' : ''}`} aria-hidden="true" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                    {selectedPoi.ward?.name || t('district4')}
                  </span>
                  <span className="text-[12px] text-white/55">{t('commonRadius', { n: selectedPoi.radiusMeters })}</span>
                </div>
                <h3 className="line-clamp-1 text-[15px] font-bold text-white">{selectedPoi.name}</h3>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-white/55">
                  {selectedPoi.translations?.[0]?.description}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
              <button
                onClick={() => handlePlayPoi(selectedPoi)}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {t('homeListenNow')}
              </button>
              <Link
                href={`/poi/${selectedPoi.id}`}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
                {t('homeViewDetail')}
              </Link>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          <div className="mb-1 flex items-center justify-between px-1 text-[12px] text-white/55">
            <span>{t('homeDestinations', { n: filteredPois.length })}</span>
            <span>{t('homeRadiusRange')}</span>
          </div>

          {filteredPois.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center">
              <MapPin className="mx-auto h-6 w-6 text-white/25" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-white/75">{t('homeNoResults')}</p>
              <button
                onClick={() => { setSearch(''); setSelectedWard('ALL'); }}
                className="mt-2 text-xs font-semibold text-emerald-400 underline underline-offset-2"
              >
                {t('commonClearFilters')}
              </button>
            </div>
          )}

          {filteredPois.map((poi) => {
            const isSelected = selectedPoi?.id === poi.id;
            return (
              <div
                key={poi.id}
                className={`flex w-full items-center gap-2 rounded-xl border p-2.5 transition ${
                  isSelected
                    ? 'border-emerald-400/60 bg-white/[0.07] ring-1 ring-emerald-400/25'
                    : 'border-transparent bg-white/[0.025] hover:border-white/10 hover:bg-white/[0.05]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectPoi(poi)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  aria-pressed={isSelected}
                  aria-label={t('homeSelectPoi', { name: poi.name })}
                >
                  <img
                    src={poi.images?.[0]?.imageUrl || PLACEHOLDER}
                    alt=""
                    width="52"
                    height="52"
                    loading="lazy"
                    className="h-[52px] w-[52px] shrink-0 rounded-lg object-cover"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="mb-0.5 flex items-center gap-1.5">
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-white/60">
                        {poi.ward?.name ?? t('district4')}
                      </span>
                      {poi.busStop && <span className="truncate text-[11px] text-white/55">{t('commonBusStop', { name: poi.busStop.name })}</span>}
                    </span>
                    <span className="block truncate text-[13px] font-semibold text-white">{poi.name}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-white/55">
                      {poi.busStop ? t('homeNearBusStop', { name: poi.busStop.name }) : t('homePlayRadius', { n: poi.radiusMeters })}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePlayPoi(poi)}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-400/10 text-emerald-400 transition-colors hover:bg-emerald-600 hover:text-white"
                  title={t('commonPlayThis')}
                  aria-label={t('homePlayPoiAria', { name: poi.name })}
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/list"
            className="flex items-center justify-between rounded-xl px-2 py-2 text-[12px] font-semibold text-white/55 transition-colors hover:bg-white/5 hover:text-white"
          >
            <span className="flex items-center gap-2"><Navigation className="h-3.5 w-3.5" aria-hidden="true" /> {t('homeFullList')}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <div className="relative h-[calc(100dvh-8.5rem)] flex-1 overflow-hidden md:h-[calc(100vh-4rem)]">
        <MapView
          pois={filteredPois}
          totalPois={pois.length}
          selectedPoi={selectedPoi}
          onSelectPoi={handleSelectPoi}
          onPlayPoi={handlePlayPoi}
        />
      </div>
    </div>
  );
}
