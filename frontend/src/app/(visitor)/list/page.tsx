'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useState } from 'react';
import { VisitorCatalogContent } from '@/components/visitor/VisitorCatalog';
import type { VisitorCatalog } from '@/services/visitorCatalog';
import { Poi } from '@/types';
import {
  Search,
  MapPin,
  Volume2,
  Heart,
  ChevronRight,
  ArrowUpDown,
  Compass,
  Landmark,
  ListFilter,
  Navigation,
} from 'lucide-react';
import Link from 'next/link';
import { usePlayerStore } from '@/stores/playerStore';
import { useFavoriteStore } from '@/stores/favoriteStore';
import { formatDistance, haversineMeters } from '@/lib/geo';

const PLACEHOLDER = '/images/poi-placeholder.svg';

export default function PoiListPage() {
  return <VisitorCatalogContent>{(catalog) => <PoiListPageContent {...catalog} />}</VisitorCatalogContent>;
}

function PoiListPageContent({ pois, wards, tours }: VisitorCatalog) {
  const t = useVisitorTranslation();
  const [search, setSearch] = useState('');
  const [selectedWard, setSelectedWard] = useState<number | 'ALL'>('ALL');
  const [selectedTour, setSelectedTour] = useState<number | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'DISTANCE' | 'NAME'>('DISTANCE');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);

  const playPoi = usePlayerStore(state => state.playPoi);
  const { isFavorite, toggleFavorite } = useFavoriteStore();

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const onPosition = (pos: GeolocationPosition) =>
      setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    navigator.geolocation.getCurrentPosition(onPosition, () => undefined, {
      enableHighAccuracy: false, maximumAge: 60000, timeout: 15000,
    });
    const watchId = navigator.geolocation.watchPosition(onPosition, () => undefined, {
      enableHighAccuracy: false, maximumAge: 60000, timeout: 20000,
    });
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  function distanceFor(poi: Poi): number | null {
    return position ? haversineMeters(position.lat, position.lng, poi.latitude, poi.longitude) : null;
  }

  const tourPoiIds = selectedTour === 'ALL'
    ? null
    : new Set(tours.find((tour) => tour.id === selectedTour)?.pois?.map((stop) => stop.poi.id) ?? []);

  let filteredPois = pois.filter((poi) => {
    const matchSearch =
      poi.name.toLowerCase().includes(search.toLowerCase()) ||
      poi.translations?.some((t) => t.description.toLowerCase().includes(search.toLowerCase()));
    const matchWard = selectedWard === 'ALL' || poi.wardId === selectedWard;
    const matchFavorite = !onlyFavorites || isFavorite(poi.id);
    const matchTour = !tourPoiIds || tourPoiIds.has(poi.id);
    return matchSearch && matchWard && matchFavorite && matchTour;
  });

  if (sortBy === 'NAME') {
    filteredPois = [...filteredPois].sort((a, b) => a.name.localeCompare(b.name));
  } else if (position) {
    filteredPois = [...filteredPois].sort((a, b) => distanceFor(a)! - distanceFor(b)!);
  }

  const hasFilters = search !== '' || selectedWard !== 'ALL' || selectedTour !== 'ALL' || onlyFavorites;

  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="rise-in mb-7 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Khám phá văn hóa & lịch sử Quận 4")}
            </p>
            <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-[2.75rem]">
              {t("Điểm thuyết minh tự động")}
            </h1>
            <p className="page-lede mt-2 max-w-xl">
              {t("Thuyết minh đa ngôn ngữ kích hoạt theo GPS hoặc mã QR — không cần đăng nhập, chỉ cần bật định vị.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="chip">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <strong className="text-slate-900">{pois.length}</strong> {t("điểm")}
            </span>
            <span className="chip">
              <Landmark className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <strong className="text-slate-900">{wards.length}</strong> {t("phường")}
            </span>
          </div>
        </header>

        <section className="surface-card mb-7 p-3.5 md:p-4" aria-label={t("Bộ lọc điểm tham quan")}>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <label htmlFor="list-search" className="sr-only">{t("Tìm kiếm theo tên di tích, địa danh, lịch sử")}</label>
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="list-search"
                type="text"
                name="search"
                autoComplete="off"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("Tìm điểm di tích, địa danh, món ăn…")}
                className="field pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSortBy(sortBy === 'DISTANCE' ? 'NAME' : 'DISTANCE')}
                className="btn-secondary min-h-[42px] px-3 text-xs"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {sortBy === 'DISTANCE' ? t("Khoảng cách") : t("Tên A–Z")}
              </button>

              <button
                type="button"
                onClick={() => setOnlyFavorites(!onlyFavorites)}
                aria-pressed={onlyFavorites}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  onlyFavorites
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} aria-hidden="true" />
                {t("Đã thích")}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="mr-1 hidden items-center gap-1 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:flex">
              <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Khu vực")}
            </span>
            <button
              type="button"
              onClick={() => setSelectedWard('ALL')}
              className={`min-h-[34px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                selectedWard === 'ALL'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t("Tất cả (")}{pois.length})
            </button>
            {wards.map((w) => (
              <button
                type="button"
                key={w.id}
                onClick={() => setSelectedWard(w.id)}
                className={`min-h-[34px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                  selectedWard === w.id
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                P. {w.name}
              </button>
            ))}
          </div>

          {tours.length > 0 && (
            <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
              <label htmlFor="list-tour-select" className="shrink-0 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-500">
                {t("Tuyến tour")}
              </label>
              <select
                id="list-tour-select"
                name="tour"
                value={selectedTour}
                onChange={(e) => setSelectedTour(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                className="field max-w-xs py-1.5 text-xs"
              >
                <option value="ALL">{t("Tất cả tuyến")}</option>
                {tours.map((tour) => (
                  <option key={tour.id} value={tour.id}>{tour.name}</option>
                ))}
              </select>
            </div>
          )}
        </section>

        {filteredPois.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPois.map((poi) => {
              const isFav = isFavorite(poi.id);
              const mainImage = poi.images?.[0]?.imageUrl || PLACEHOLDER;
              const distance = distanceFor(poi);

              return (
                <article
                  key={poi.id}
                  className="group flex overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift md:flex-col"
                >
                  <div className="relative h-auto w-32 shrink-0 overflow-hidden bg-slate-100 sm:w-40 md:h-48 md:w-full">
                    <Link href={`/poi/${poi.id}`} className="block h-full w-full" aria-label={`Xem ${poi.name}`}>
                      <img
                        src={mainImage}
                        alt={poi.name}
                        width="640"
                        height="420"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </Link>

                    <span className="absolute bottom-2 left-2 rounded-md bg-[#12231e]/80 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {distance == null ? t("Bật GPS để xem khoảng cách") : t("Cách {0}", formatDistance(distance))}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(poi.id)}
                      className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm backdrop-blur-sm transition-colors hover:text-rose-500"
                      aria-label={isFav ? t("Bỏ yêu thích") : t("Lưu vào yêu thích")}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-4 md:p-5">
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="chip-brand py-0.5">{poi.ward?.name ?? t("Quận 4")}</span>
                        {poi.busStop && (
                          <span className="truncate text-[12px] text-slate-500">{t("Trạm")} {poi.busStop.name}</span>
                        )}
                      </div>

                      <Link href={`/poi/${poi.id}`}>
                        <h2 className="line-clamp-1 text-[15px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-emerald-800 md:text-base">
                          {poi.name}
                        </h2>
                      </Link>

                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
                        {poi.translations?.[0]?.description || t("Điểm tham quan nổi bật tại Quận 4.")}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-emerald-700">
                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                        {poi.radiusMeters}m
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => playPoi(poi, true)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("Nghe")}
                        </button>

                        <Link
                          href={`/poi/${poi.id}`}
                          className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900"
                          aria-label={t("Xem chi tiết") + ' ' + poi.name}
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="surface-card px-6 py-16 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              <MapPin className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{t("Không tìm thấy địa điểm nào")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("Thử từ khóa khác hoặc bỏ bộ lọc để xem toàn bộ điểm thuyết minh.")}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setSearch(''); setSelectedWard('ALL'); setSelectedTour('ALL'); setOnlyFavorites(false); }}
                className="btn-primary mt-5"
              >
                {t("Xóa bộ lọc")}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
