'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { VisitorCatalogContent } from '@/components/visitor/VisitorCatalog';
import type { VisitorCatalog } from '@/services/visitorCatalog';
import type { Poi } from '@/types';
import GoogleDirectionsModal from '@/components/visitor/GoogleDirectionsModal';
import { usePlayerStore } from '@/stores/playerStore';
import { useLanguageStore } from '@/stores/languageStore';
import { useAssistantStore } from '@/stores/assistantStore';
import { useFavoriteStore } from '@/stores/favoriteStore';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';
import {
  ArrowLeft,
  Volume2,
  Navigation,
  Sparkles,
  MapPin,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Share2,
  Heart,
  Compass,
  Bus,
  ChevronRight,
} from 'lucide-react';

const PLACEHOLDER = '/images/poi-placeholder.svg';

export default function PoiDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useVisitorI18n();
  return (
    <VisitorCatalogContent>
      {({ pois, tours }) => {
        const poi = pois.find((item) => String(item.id) === id);
        return poi
          ? <PoiDetailContent key={poi.id} poi={poi} pois={pois} tours={tours} />
          : <p role="alert" className="p-6">{t('poiNotFound')}</p>;
      }}
    </VisitorCatalogContent>
  );
}

function PoiDetailContent({ poi, pois, tours }: { poi: Poi; pois: Poi[]; tours: VisitorCatalog['tours'] }) {
  const router = useRouter();
  const { t } = useVisitorI18n();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [customQuestion, setCustomQuestion] = useState('');
  const [isDirectionsOpen, setIsDirectionsOpen] = useState(false);

  const { currentPoi, isPlaying, playPoi, pause, resume, seek, currentTime, duration, playbackRate: playbackSpeed, setPlaybackRate: setPlaybackSpeed } = usePlayerStore();
  const { currentLang } = useLanguageStore();
  const { sendMessage } = useAssistantStore();
  const { isFavorite, toggleFavorite } = useFavoriteStore();

  const isCurrentPlaying = currentPoi?.id === poi.id && isPlaying;
  const isFav = isFavorite(poi.id);

  // Tìm bản dịch theo ngôn ngữ đang chọn hoặc Fallback sang tiếng Việt
  const translation =
    poi.translations?.find((item) => item.languageCode === currentLang) ||
    poi.translations?.find((item) => item.languageCode === 'vi') ||
    poi.translations?.[0];
  const isTranslationFallback = !!translation && translation.languageCode !== currentLang;
  const relatedTours = tours.filter((tour) => tour.pois?.some((stop) => stop.poi.id === poi.id));

  const handleAskAI = (presetQuestion: string) => {
    sendMessage(presetQuestion, poi.id, currentLang);
    router.push('/assistant');
  };

  const handleCustomAskAI = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuestion.trim()) return;
    sendMessage(customQuestion, poi.id, currentLang);
    router.push('/assistant');
  };

  // Các điểm lân cận cùng phường hoặc ngẫu nhiên
  const nearbyPois = pois.filter((p) => p.id !== poi.id).slice(0, 3);
  const formatTime = (seconds: number) => {
    const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
  };
  const audioDuration = poi.audios?.[0]?.durationSeconds || duration || 60;

  const images = poi.images && poi.images.length > 0
    ? poi.images
    : [{ id: 999, poiId: poi.id, imageUrl: PLACEHOLDER, isPrimary: true }];

  return (
    <div className="min-h-screen pb-28 pt-0 md:pt-6">
      <div className="sticky top-16 z-30 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-[#fbf8f1]/95 px-3 py-3 backdrop-blur-xl md:hidden">
        <Link
          href="/"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
          aria-label={t('commonBackToMap')}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <span className="min-w-0 flex-1 truncate text-center text-sm font-bold text-slate-900">{poi.name}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={() => toggleFavorite(poi.id)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:text-rose-500"
            aria-label={isFav ? t('poiUnfav') : t('poiFav')}
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: poi.name, url: window.location.href });
              }
            }}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50"
            aria-label={t('poiShare')}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-0 md:px-6 lg:px-8">
        <nav className="mb-6 hidden items-center gap-2 text-xs text-slate-500 md:flex" aria-label={t('poiBreadcrumb')}>
          <Link href="/" className="transition-colors hover:text-emerald-700">{t('navMap')}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/list" className="transition-colors hover:text-emerald-700">{t('poiBreadcrumbList')}</Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-sm truncate font-semibold text-slate-900">{poi.name}</span>
        </nav>

        {/* 2-Column Split Layout on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Column: Media & Story Content (8 cols on lg) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-6">
            {/* Hero Image Section */}
            <div className="relative overflow-hidden bg-slate-900 shadow-soft md:rounded-2xl">
              <div className="relative h-64 w-full sm:h-80 md:h-[26rem]">
                <img
                  src={images[activeImageIdx]?.imageUrl || images[0].imageUrl}
                  alt={poi.name}
                  width="1200"
                  height="800"
                  loading="eager"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d1f1a]/95 via-[#0d1f1a]/25 to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 md:bottom-7 md:left-7 md:right-36">
                  <span className="rounded-full bg-emerald-300 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0d1f1a]">
                    {poi.ward?.name || t('district4')}
                  </span>
                  <h1 className="mt-2 font-display text-[1.75rem] font-semibold leading-[1.08] text-white md:text-[2.35rem] lg:text-[2.7rem]">
                    {translation?.title || poi.name}
                  </h1>
                </div>
              </div>

              {images.length > 1 && (
                <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-xl border border-white/20 bg-[#0d1f1a]/65 p-1.5 backdrop-blur-md">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImageIdx(idx)}
                      className={`h-10 w-10 overflow-hidden rounded-lg border-2 transition ${
                        activeImageIdx === idx ? 'scale-105 border-emerald-400' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                      aria-label={t('poiViewImage', { n: idx + 1 })}
                    >
                      <img src={img.imageUrl} alt="" width="48" height="48" loading="lazy" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Title & Tags Header */}
            <div className="surface-card hidden p-6 md:block md:p-7">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="chip-brand">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('poiWard', { name: poi.ward?.name || t('district4') })}
                </span>
                {poi.busStopName && (
                  <span className="chip">
                    <Bus className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    {t('commonBusStop', { name: poi.busStopName })}
                  </span>
                )}
                <span className="chip">{t('poiPlayRadius', { n: poi.radiusMeters })}</span>
              </div>

              <p className="text-sm leading-relaxed text-slate-600">
                {t('poiGeoInfo')}
              </p>
              {isTranslationFallback && (
                <span className="mt-3 inline-block rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                  {t('poiTranslationFallback', {
                    lang: currentLang.toUpperCase(),
                    fallback: translation!.languageCode.toUpperCase(),
                  })}
                </span>
              )}
              <p className="mt-2 text-xs font-medium text-slate-500">
                {t('poiCoords', { lat: poi.latitude.toFixed(4), lng: poi.longitude.toFixed(4) })}
              </p>
            </div>

            {/* Audio Player Card */}
            <div className="px-4 md:px-0">
              <div className="surface-card p-5 md:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-slate-600">
                    <Volume2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                    {t('poiPlayerTitle')}
                  </span>
                  <span className="chip-brand py-0.5">
                    {poi.audios?.[0]?.isPrerecorded ? t('poiAudioRecorded') : t('poiAiVoice')}
                  </span>
                </div>

                <div className="mb-4 space-y-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const pos = (e.clientX - rect.left) / rect.width;
                      seek(pos * audioDuration);
                    }}
                    className="h-2.5 w-full cursor-pointer overflow-hidden rounded-full bg-slate-200 transition-colors hover:bg-slate-300"
                    aria-label={t('poiSeekAria')}
                  >
                    <span
                      className="block h-full rounded-full bg-emerald-700 transition duration-150"
                      style={{ width: `${isCurrentPlaying ? (currentTime / (duration || 1)) * 100 : 0}%` }}
                    />
                  </button>
                  <div className="flex justify-between text-[12px] font-semibold tabular-nums text-slate-500">
                    <span>{formatTime(isCurrentPlaying ? currentTime : 0)}</span>
                    <span>{formatTime(audioDuration)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex shrink-0 items-center gap-0.5 rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold sm:gap-1 sm:p-1">
                    {[1.0, 1.25, 1.5].map((speed) => (
                      <button
                        key={speed}
                        onClick={() => setPlaybackSpeed(speed)}
                        className={`min-h-[28px] rounded-lg px-1.5 transition-colors sm:min-h-[30px] sm:px-2 ${
                          playbackSpeed === speed ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                        }`}
                        aria-pressed={playbackSpeed === speed}
                      >
                        {speed}x
                      </button>
                    ))}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-5">
                    <button
                      onClick={() => seek(Math.max(0, currentTime - 10))}
                      className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 sm:h-10 sm:w-10"
                      aria-label={t('poiBack10')}
                      title={t('poiBack10')}
                    >
                      <RotateCcw className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </button>

                    <button
                      onClick={() => {
                        if (isCurrentPlaying) {
                          pause();
                        } else if (currentPoi?.id === poi.id) {
                          resume();
                        } else {
                          playPoi(poi, true);
                        }
                      }}
                      className="grid h-12 w-12 place-items-center rounded-full bg-emerald-700 text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0 active:scale-95 sm:h-14 sm:w-14"
                      aria-label={isCurrentPlaying ? t('poiPauseAudio') : t('poiPlayAudio')}
                    >
                      {isCurrentPlaying ? (
                        <Pause className="h-5 w-5 fill-current sm:h-6 sm:w-6" aria-hidden="true" />
                      ) : (
                        <Play className="ml-0.5 h-5 w-5 fill-current sm:h-6 sm:w-6" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      onClick={() => seek(Math.min(duration, currentTime + 10))}
                      className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 sm:h-10 sm:w-10"
                      aria-label={t('poiForward10')}
                      title={t('poiForward10')}
                    >
                      <RotateCw className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="hidden w-16 sm:block" aria-hidden="true" />
                </div>
              </div>
            </div>

            {/* Story & Historical Content */}
            <div className="px-4 md:px-0">
              <article className="surface-card space-y-4 p-6 md:p-8">
                <p className="section-kicker">{t('poiStoryKicker')}</p>
                <h2 className="flex items-center gap-2 font-display text-[1.6rem] font-semibold text-slate-900">
                  <Compass className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  {t('poiStoryTitle')}
                </h2>

                <div className="space-y-4 text-[15px] leading-[1.75] text-slate-600">
                  <p>{translation?.description}</p>

                  {translation?.narrationScript && (
                    <blockquote className="rounded-2xl border-l-4 border-emerald-600 bg-emerald-50/70 p-4 text-[13px] italic leading-relaxed text-slate-700 md:text-sm">
                      <p className="mb-1 flex items-center gap-1.5 text-[12px] font-bold not-italic uppercase tracking-[0.12em] text-emerald-800">
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('poiNarrationLabel')}
                      </p>
                      “{translation.narrationScript}”
                    </blockquote>
                  )}
                </div>
              </article>
            </div>
          </div>

          {/* Right Column: AI Assistant & Quick Actions (4-5 cols on lg) */}
          <div className="lg:col-span-5 xl:col-span-4 px-4 md:px-0 space-y-6">
            {/* Quick Actions Card (Desktop & Mobile) */}
            <div className="surface-card space-y-3 p-5">
              <h3 className="section-kicker">{t('poiQuickActions')}</h3>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsDirectionsOpen(true)}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
                >
                  <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('poiDirections')}</span>
                </button>

                <button
                  onClick={() => toggleFavorite(poi.id)}
                  aria-pressed={isFav}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                    isFav
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Heart className={`h-4 w-4 shrink-0 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} aria-hidden="true" />
                  <span>{isFav ? t('poiFavorited') : t('poiSavePoi')}</span>
                </button>
              </div>
            </div>

            {/* "Hỏi AI về địa danh này" Contextual Box */}
            <div className="visitor-hero space-y-4 rounded-2xl border border-emerald-900/40 p-6 text-white shadow-soft">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500 text-[#0d1f1a] shadow-sm">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-white">
                    {t('poiAskAi')}
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      {t('poiPoiContext')}
                    </span>
                  </h3>
                  <p className="truncate text-[12px] text-white/55">{t('poiLearnMore', { name: poi.name })}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                {[t('poiQ1'), t('poiQ2'), t('poiQ3'), t('poiQ4')].map((question) => (
                  <button
                    key={question}
                    onClick={() => handleAskAI(question)}
                    className="group flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-left text-[12px] text-white/75 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
                  >
                    <span className="truncate">{question}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/35 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-300" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <form onSubmit={handleCustomAskAI} className="pt-1">
                <div className="relative">
                  <label htmlFor="ask-ai-input" className="sr-only">{t('poiAskAria')}</label>
                  <input
                    id="ask-ai-input"
                    type="text"
                    name="question"
                    autoComplete="off"
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder={t('poiAskPlaceholder')}
                    className="w-full rounded-xl border border-white/15 bg-white/[0.07] py-2.5 pl-3.5 pr-11 text-xs text-white outline-none transition-colors placeholder:text-white/35 focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg bg-emerald-500 text-[#0d1f1a] transition-colors hover:bg-emerald-400"
                    aria-label={t('poiSendAria')}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>

            {relatedTours.length > 0 && (
              <div className="surface-card space-y-3 p-5">
                <h3 className="section-kicker flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  {t('poiInTours')}
                </h3>
                <div className="space-y-2">
                  {relatedTours.map((tour) => (
                    <Link
                      key={tour.id}
                      href="/tours"
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2.5 text-xs transition-colors hover:border-slate-200 hover:bg-slate-50"
                    >
                      <span className="truncate font-semibold text-slate-800">{tour.name}</span>
                      <span className="shrink-0 text-slate-500">{t('poiStops', { n: tour.pois?.length ?? 0 })}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Nearby POIs in District 4 */}
            {nearbyPois.length > 0 && (
              <div className="surface-card space-y-3 p-5">
                <h3 className="section-kicker flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  {t('poiNearby')}
                </h3>

                <div className="space-y-1.5">
                  {nearbyPois.map((item) => (
                    <Link
                      key={item.id}
                      href={`/poi/${item.id}`}
                      className="group flex items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-slate-100 hover:bg-slate-50"
                    >
                      <img
                        src={item.images?.[0]?.imageUrl || PLACEHOLDER}
                        alt=""
                        width="48"
                        height="48"
                        loading="lazy"
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-xs font-bold text-slate-900 transition-colors group-hover:text-emerald-800">
                          {item.name}
                        </h4>
                        <p className="mt-0.5 text-[12px] text-slate-500">
                          {item.ward?.name ? `${item.ward.name} · ` : ''}{t('commonRadius', { n: item.radiusMeters })}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Google Maps Directions Modal */}
      <GoogleDirectionsModal
        poi={poi}
        isOpen={isDirectionsOpen}
        onClose={() => setIsDirectionsOpen(false)}
      />
    </div>
  );
}