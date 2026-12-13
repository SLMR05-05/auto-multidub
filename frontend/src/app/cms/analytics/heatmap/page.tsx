'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { Flame, MapPin, RefreshCw, Route } from 'lucide-react';
import { getHeatmap, getTransitions } from '@/services/cmsAnalytics';
import { listCmsTours } from '@/services/cmsTours';
import { formatDistance } from '@/lib/geo';
import type { Tour } from '@/types';
import { DISTRICT_4, heat, nearby, type Spot } from './heat';

const HeatMap = dynamic(() => import('./HeatMap'), {
  ssr: false, loading: () => <div className="h-[460px] animate-pulse bg-slate-100" />,
});

function vietnamDate(daysAgo: number) {
  return new Date(Date.now() + (7 - 24 * daysAgo) * 3600000).toISOString().slice(0, 10);
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const WEEKDAYS = [
  { value: 1, label: 'Thứ 2' }, { value: 2, label: 'Thứ 3' }, { value: 3, label: 'Thứ 4' },
  { value: 4, label: 'Thứ 5' }, { value: 5, label: 'Thứ 6' }, { value: 6, label: 'Thứ 7' },
  { value: 7, label: 'Chủ nhật' },
];

export default function CmsHeatmap() {
  const [days, setDays] = useState(7);
  const [hourFrom, setHourFrom] = useState('');
  const [hourTo, setHourTo] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('');
  const [tourId, setTourId] = useState('');
  const [tours, setTours] = useState<Tour[]>([]);
  const [center, setCenter] = useState(DISTRICT_4);
  const [focus, setFocus] = useState<Spot | null>(null);
  const [gps, setGps] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<{ key: string; data: Awaited<ReturnType<typeof getHeatmap>> | null }>();
  const [transitions, setTransitions] = useState<Awaited<ReturnType<typeof getTransitions>> | null>();
  const from = vietnamDate(days - 1);
  const to = vietnamDate(0);
  const filterKey = [from, to, hourFrom, hourTo, dayOfWeek, tourId, gps].join('|');
  const invalid = Boolean(hourFrom && hourTo && Number(hourFrom) > Number(hourTo));

  useEffect(() => {
    const controller = new AbortController();
    listCmsTours({ page: 0, size: 50 }, controller.signal)
      .then(data => { if (!controller.signal.aborted) setTours(data.content); })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getTransitions(from, to, controller.signal)
      .then(data => { if (!controller.signal.aborted) setTransitions(data); })
      .catch(() => { if (!controller.signal.aborted) setTransitions(null); });
    return () => controller.abort();
  }, [from, to, refresh]);

  useEffect(() => {
    if (invalid) return;
    const controller = new AbortController();
    const { signal } = controller;
    let busy = false;
    async function load() {
      if (busy || signal.aborted) return;
      busy = true;
      try {
        const data = await getHeatmap(from, to, {
          hourFrom: hourFrom === '' ? undefined : Number(hourFrom),
          hourTo: hourTo === '' ? undefined : Number(hourTo),
          dayOfWeek: dayOfWeek === '' ? undefined : Number(dayOfWeek),
          tourId: tourId === '' ? undefined : Number(tourId),
        }, gps, signal);
        if (!signal.aborted) setResult(prev =>
          prev?.key === filterKey && JSON.stringify(prev.data) === JSON.stringify(data) ? prev : { key: filterKey, data });
      } catch {
        if (!signal.aborted) setResult({ key: filterKey, data: null });
      } finally {
        busy = false;
      }
    }
    void load();
    const visible = () => {
      if (document.hidden) return;
      if (to !== vietnamDate(0)) setRefresh(n => n + 1);
      else void load();
    };
    const channel = !gps && 'BroadcastChannel' in window ? new BroadcastChannel('seminar.playback') : null;
    if (channel) channel.onmessage = visible;
    document.addEventListener('visibilitychange', visible);
    const timer = window.setInterval(visible, gps ? 60000 : 10000);
    return () => {
      controller.abort();
      channel?.close();
      document.removeEventListener('visibilitychange', visible);
      window.clearInterval(timer);
    };
  }, [filterKey, from, to, invalid, gps, hourFrom, hourTo, dayOfWeek, tourId, refresh]);

  const data = result?.key === filterKey ? result.data : undefined;
  const spots = useMemo(() => nearby(data?.spots ?? [], center), [data, center]);
  const total = spots.reduce((sum, p) => sum + p.count, 0);
  const unit = gps ? 'thiết bị' : 'lượt nghe';
  const location = center === DISTRICT_4 ? 'Quận 4' : center.lat.toFixed(4) + ', ' + center.lng.toFixed(4);
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Bản đồ nhiệt và luồng di chuyển</h1>
        <button className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-emerald-700" onClick={() => setRefresh(n => n + 1)}>
          <RefreshCw size={15} /> Làm mới
        </button>
      </header>
      <div onChange={() => setFocus(null)} className="flex flex-wrap items-end gap-3 rounded-2xl border bg-white p-4 text-sm">
        <label className="block min-w-0 flex-auto text-xs font-medium text-slate-600">Khoảng thời gian{' '}
          <select value={days} onChange={(event) => setDays(Number(event.target.value))} className="mt-1 block w-full max-w-xs rounded-lg border-slate-200 border bg-slate-50 px-2 py-2 text-sm text-slate-900">
            <option value={1}>Hôm nay</option><option value={7}>7 ngày</option><option value={30}>30 ngày</option>
          </select>
        </label>
        <label className="block min-w-0 flex-auto text-xs font-medium text-slate-600">Từ giờ{' '}
          <select value={hourFrom} onChange={(event) => setHourFrom(event.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border-slate-200 border bg-slate-50 px-2 py-2 text-sm text-slate-900">
            <option value="">Tất cả</option>
            {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
          </select>
        </label>
        <label className="block min-w-0 flex-auto text-xs font-medium text-slate-600">Đến giờ{' '}
          <select value={hourTo} onChange={(event) => setHourTo(event.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border-slate-200 border bg-slate-50 px-2 py-2 text-sm text-slate-900">
            <option value="">Tất cả</option>
            {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
          </select>
        </label>
        <label className="block min-w-0 flex-auto text-xs font-medium text-slate-600">Ngày trong tuần{' '}
          <select value={dayOfWeek} onChange={(event) => setDayOfWeek(event.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border-slate-200 border bg-slate-50 px-2 py-2 text-sm text-slate-900">
            <option value="">Tất cả</option>
            {WEEKDAYS.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
          </select>
        </label>
        <label className="block min-w-0 flex-auto text-xs font-medium text-slate-600">Tuyến tour{' '}
          <select value={tourId} onChange={(event) => setTourId(event.target.value)} className="mt-1 block w-full max-w-xs rounded-lg border-slate-200 border bg-slate-50 px-2 py-2 text-sm text-slate-900">
            <option value="">Tất cả</option>
            {tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name}</option>)}
          </select>
        </label>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex rounded-xl bg-slate-100 p-1 text-sm font-semibold">
            {['Lượt nghe', 'Thiết bị GPS'].map((label, i) => (
              <button key={label} aria-pressed={gps === Boolean(i)} onClick={() => { setGps(Boolean(i)); setFocus(null); }}
                className="rounded-lg px-4 py-2 text-slate-600 aria-pressed:bg-emerald-700 aria-pressed:text-white">{label}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-600">
            <MapPin className="text-emerald-600" size={16} /> {location} · Bán kính 5 km
            {center !== DISTRICT_4 && <button className="font-semibold text-emerald-700" onClick={() => { setCenter(DISTRICT_4); setFocus(null); }}>Về Quận 4</button>}
          </div>
        </div>
        {invalid ? <p className="p-4 text-amber-800" role="alert">Giờ bắt đầu phải sớm hơn hoặc bằng giờ kết thúc.</p>
          : data === undefined ? <p className="p-4" role="status">Đang tải dữ liệu…</p>
          : data === null ? <p className="p-4 text-red-700" role="alert">Không tải được bản đồ nhiệt. Kiểm tra quyền và kết nối.</p>
          : <div className="grid xl:grid-cols-[minmax(0,1fr)_310px]">
            <div className="min-w-0">
              <HeatMap key={center === DISTRICT_4 ? 'district' : 'custom'} center={center} spots={spots} unit={unit}
                focus={spots.some(p => p.id === focus?.id) ? focus : null} onCenter={point => { setFocus(null); setCenter(point); }} />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-medium">Ít
                  <span className="h-2 w-28 rounded-full bg-gradient-to-r from-yellow-400 via-orange-500 to-red-600" /> Nhiều
                </div>
                <span>{gps ? 'Ẩn ô có dưới ' + data.minDevices + ' thiết bị.' : 'Tính theo vị trí điểm thuyết minh · Giờ Việt Nam'}</span>
              </div>
            </div>
            <aside className="border-l border-t border-slate-200 p-4 xl:border-t-0">
              <h2 className="flex items-center gap-2 font-bold"><Flame className="text-orange-600" size={20} />
                {gps ? 'Mật độ thiết bị' : 'Điểm nghe nhiều nhất'}
              </h2>
              <p className="mb-3 mt-1 text-sm text-slate-500" aria-live="polite">
                {gps ? spots.length + ' ô GPS' : total.toLocaleString('vi-VN') + ' lượt nghe · ' + spots.length + ' địa điểm'}
              </p>
              {!spots.length && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                {gps ? 'Chưa có dữ liệu đạt ngưỡng trong khoảng này.' : 'Chưa có lượt nghe trong vùng 5 km với bộ lọc này.'}
              </p>}
              <ol className="max-h-[398px] overflow-y-auto">
                {spots.map((spot, i) => (
                  <li key={spot.id} className="border-t border-slate-100">
                    <button onClick={() => setFocus({ ...spot })} aria-pressed={focus?.id === spot.id}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-slate-50 aria-pressed:bg-emerald-50">
                      <span className="text-xs font-semibold tabular-nums text-slate-400">{String(i + 1).padStart(2, '0')}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{spot.name}</span>
                        <span className="block text-xs text-slate-500">Cách tâm {formatDistance(spot.distance)}</span>
                        <span className="mt-2 block h-1.5 rounded-full bg-slate-100">
                          <span className="block h-full rounded-full" style={{ width: 100 * spot.count / spots[0].count + '%', backgroundColor: heat(spot.count).color }} />
                        </span>
                      </span>
                      <strong className="text-lg tabular-nums">{spot.count.toLocaleString('vi-VN')}</strong>
                    </button>
                  </li>
                ))}
              </ol>
            </aside>
          </div>}
      </div>
      <div className="space-y-2 rounded-2xl border bg-white p-4">
        <h2 className="flex items-center gap-2 font-bold"><Route size={19} className="text-emerald-600" /> Luồng giữa các điểm thuyết minh</h2>
        <p className="text-xs text-slate-500">Toàn khu vực · {days === 1 ? 'Hôm nay' : days + ' ngày gần nhất'}</p>
        {transitions === null ? <p>Không tải được luồng di chuyển.</p> : transitions && (!transitions.items.length ?
          <p className="text-sm text-slate-500">Chưa có luồng di chuyển.</p> :
          <ul>{transitions.items.map(item => (
            <li className="border-t py-2" key={item.fromPoiId + ':' + item.toPoiId}>
              {item.fromPoiName} → {item.toPoiName} ({item.count})
            </li>
          ))}</ul>)}
      </div>
    </section>
  );
}
