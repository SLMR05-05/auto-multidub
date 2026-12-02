'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { getHeatmap, exportHeatmapCsv } from '@/services/cmsAnalytics';
import { listCmsTours } from '@/services/cmsTours';
import type { Tour } from '@/types';

const CmsHeatmapMap = dynamic(() => import('@/components/cms/CmsHeatmapMap'), {
  ssr: false,
  loading: () => <p className="h-[360px] rounded-xl bg-slate-100 p-4 text-sm text-slate-500">Đang tải bản đồ…</p>,
});

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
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
  const [result, setResult] = useState<{ key: string; data: Awaited<ReturnType<typeof getHeatmap>> | null } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listCmsTours({ page: 0, size: 50 }, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setTours(data.content); })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const filterKey = [days, hourFrom, hourTo, dayOfWeek, tourId].join('|');

  useEffect(() => {
    const controller = new AbortController();
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - days + 1);
    getHeatmap(localDate(start), localDate(end), {
      hourFrom: hourFrom === '' ? undefined : Number(hourFrom),
      hourTo: hourTo === '' ? undefined : Number(hourTo),
      dayOfWeek: dayOfWeek === '' ? undefined : Number(dayOfWeek),
      tourId: tourId === '' ? undefined : Number(tourId),
    }, controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ key: filterKey, data });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key: filterKey, data: null });
    });
    return () => controller.abort();
  }, [filterKey, days, hourFrom, hourTo, dayOfWeek, tourId]);

  const data = result?.key === filterKey ? result.data : undefined;
  const cells = data?.[0].cells ?? [];
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Bản đồ nhiệt và luồng di chuyển</h1>
        <button
          type="button"
          onClick={() => {
            const end = new Date();
            const start = new Date(end);
            start.setDate(end.getDate() - days + 1);
            void exportHeatmapCsv(localDate(start), localDate(end), {
              hourFrom: hourFrom === '' ? undefined : Number(hourFrom),
              hourTo: hourTo === '' ? undefined : Number(hourTo),
              dayOfWeek: dayOfWeek === '' ? undefined : Number(dayOfWeek),
              tourId: tourId === '' ? undefined : Number(tourId),
            }).catch(() => undefined);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Xuất CSV nhiệt
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="block">Khoảng thời gian{' '}
          <select value={days} onChange={(event) => setDays(Number(event.target.value))} className="rounded border p-2">
            <option value={1}>Hôm nay</option><option value={7}>7 ngày</option><option value={30}>30 ngày</option>
          </select>
        </label>
        <label className="block">Từ giờ{' '}
          <select value={hourFrom} onChange={(event) => setHourFrom(event.target.value)} className="rounded border p-2">
            <option value="">Tất cả</option>
            {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
          </select>
        </label>
        <label className="block">Đến giờ{' '}
          <select value={hourTo} onChange={(event) => setHourTo(event.target.value)} className="rounded border p-2">
            <option value="">Tất cả</option>
            {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
          </select>
        </label>
        <label className="block">Ngày trong tuần{' '}
          <select value={dayOfWeek} onChange={(event) => setDayOfWeek(event.target.value)} className="rounded border p-2">
            <option value="">Tất cả</option>
            {WEEKDAYS.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
          </select>
        </label>
        <label className="block">Tuyến tour{' '}
          <select value={tourId} onChange={(event) => setTourId(event.target.value)} className="rounded border p-2">
            <option value="">Tất cả</option>
            {tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name}</option>)}
          </select>
        </label>
      </div>
      {data === undefined && <p role="status">Đang tải dữ liệu…</p>}
      {data === null && <p role="alert">Không tải được bản đồ nhiệt. Kiểm tra quyền và kết nối.</p>}
      {data && (
        <>
          <div className="rounded-xl border bg-white p-4">
            <p className="mb-3 text-sm">Các ô có ít hơn {data[0].minDevices} thiết bị được ẩn.</p>
            {!cells.length ? <p>Chưa có dữ liệu đạt ngưỡng trong khoảng này.</p> : (
              <CmsHeatmapMap cells={cells} minDevices={data[0].minDevices} />
            )}
          </div>
          <div className="space-y-2 rounded-xl border bg-white p-4">
            <h2 className="font-bold">Luồng giữa các điểm thuyết minh</h2>
            {!data[1].items.length ? <p>Chưa có luồng di chuyển.</p> : (
              <ul>{data[1].items.map((item) => (
                <li className="border-t py-2" key={`${item.fromPoiId}:${item.toPoiId}`}>
                  {item.fromPoiName} → {item.toPoiName} ({item.count})
                </li>
              ))}</ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
