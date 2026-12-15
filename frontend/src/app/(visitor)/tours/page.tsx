'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { VisitorCatalogContent } from '@/components/visitor/VisitorCatalog';
import type { VisitorCatalog } from '@/services/visitorCatalog';
import { Compass, Clock, MapPin, ChevronRight, Play, Route } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { usePlayerStore } from '@/stores/playerStore';
import TourRouteMap from '@/components/visitor/TourRouteMap';

export default function ToursPage() {
  return <VisitorCatalogContent>{(catalog) => <ToursPageContent {...catalog} />}</VisitorCatalogContent>;
}

function ToursPageContent({ tours }: VisitorCatalog) {
  const t = useVisitorTranslation();
  const playPoi = usePlayerStore(state => state.playPoi);
  const [routeTourId, setRouteTourId] = useState<number | null>(null);
  const routeTour = tours.find((tour) => tour.id === routeTourId) ?? null;

  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="rise-in mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Hành trình khám phá trọn vẹn")}
            </p>
            <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-[2.75rem]">
              {t("Tuyến tour theo chủ đề")}
            </h1>
            <p className="page-lede mt-2 max-w-xl">
              {t("Lộ trình nối tuyến tối ưu, thuyết minh GPS tự động lần lượt qua từng trạm dừng.")}
            </p>
          </div>

          <span className="chip">
            <Route className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <strong className="text-slate-900">{tours.length}</strong> {t("tuyến sẵn sàng")}
          </span>
        </header>

        {tours.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {tours.map((tour) => {
              const stopCount = tour.pois?.length || 0;
              const firstPoiId = tour.pois?.[0]?.poi.id;

              return (
                <article
                  key={tour.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <div className="relative h-44 overflow-hidden bg-[#12231e] sm:h-48">
                    {tour.coverImageUrl ? (
                      <img
                        src={tour.coverImageUrl}
                        alt={tour.name}
                        width={800}
                        height={450}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="visitor-hero flex h-full w-full items-center justify-center">
                        <Route aria-hidden="true" className="h-10 w-10 text-emerald-300/70" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d1f1a]/90 via-[#0d1f1a]/20 to-transparent" />

                    <span className="absolute left-3 top-3 rounded-full bg-emerald-300 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0d1f1a]">
                      {t("Tour chủ đề")}
                    </span>

                    <div className="absolute bottom-3 left-4 right-4">
                      <div className="mb-1 flex flex-wrap items-center gap-3 text-[12px] font-semibold text-emerald-200">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {stopCount} {t("trạm dừng")}
                        </span>
                        {tour.estimatedMinutes ? (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {tour.estimatedMinutes} {t("phút")}
                          </span>
                        ) : null}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-white md:text-xl">{tour.name}</h2>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 md:p-6">
                    <p className="mb-4 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{tour.description}</p>

                    <div className="mb-3 flex items-center justify-between text-[12px] font-bold uppercase tracking-[0.12em] text-slate-500">
                      <span>{t("Lộ trình")}</span>
                      <span className="font-semibold normal-case tracking-normal text-emerald-700">{t("Tự động nối tuyến")}</span>
                    </div>

                    <ol className="relative mb-5 space-y-1.5 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-px before:bg-slate-200">
                      {tour.pois?.map((item, idx) => (
                        <li
                          key={item.poi.id}
                          className="group/stop relative flex items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-slate-100 hover:bg-slate-50"
                        >
                          <span className="z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold text-slate-900 transition-colors group-hover/stop:text-emerald-800">
                              {item.poi.name}
                            </span>
                            <span className="block text-[12px] text-slate-500">
                              {item.poi.ward?.name} {t("· Bán kính")} {item.poi.radiusMeters}m
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => playPoi(item.poi, true)}
                            className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-700 hover:text-white"
                            title={t("Nghe điểm này")}
                            aria-label={t("Nghe thuyết minh") + ' ' + item.poi.name}
                          >
                            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ol>

                    <div className="mt-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => setRouteTourId(tour.id)}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 px-3 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50"
                      >
                        <Route className="h-4 w-4" aria-hidden="true" /> {t("Lộ trình")}
                      </button>
                      <Link
                        href={`/poi/${firstPoiId || 1}`}
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0"
                      >
                        {t("Bắt đầu tour")}
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="surface-card px-6 py-16 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              <Route className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{t("Chưa có tuyến tour nào")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("Khám phá bản đồ để nghe thuyết minh tại từng điểm tham quan.")}
            </p>
            <Link href="/" className="btn-primary mt-5">
              {t("Mở bản đồ")} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {routeTour && (
        <TourRouteMap name={routeTour.name} stops={routeTour.pois?.map((stop) => stop.poi) ?? []} onClose={() => setRouteTourId(null)} />
      )}
    </div>
  );
}
