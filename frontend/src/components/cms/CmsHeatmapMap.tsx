'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

interface Cell {
  latitude: number;
  longitude: number;
  deviceCount: number;
  pointCount: number;
}

export default function CmsHeatmapMap({ cells, minDevices }: { cells: Cell[]; minDevices: number }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: any = null;
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !containerRef.current) return;
      map = L.map(containerRef.current, { zoomControl: true });
      if (cells.length) {
        const bounds = L.latLngBounds(cells.map(cell => L.latLng(cell.latitude, cell.longitude)));
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
      } else {
        map.setView([10.7626, 106.7045], 14);
      }
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        subdomains: 'abc',
        maxZoom: 19,
      }).addTo(map);
      const max = Math.max(1, ...cells.map((cell) => cell.deviceCount));
      for (const cell of cells) {
        const strength = cell.deviceCount / max;
        L.circle([cell.latitude, cell.longitude], {
          radius: 25 + strength * 90,
          color: '#c2410c',
          weight: 1,
          fillColor: '#f97316',
          fillOpacity: 0.22 + strength * 0.5,
        }).bindTooltip(`${cell.deviceCount} thiết bị · ${cell.pointCount} điểm GPS`).addTo(map);
      }
    });
    return () => {
      cancelled = true;
      if (map) map.remove();
    };
  }, [cells]);

  return (
    <div className="relative">
      <div className="relative isolate h-[360px] w-full overflow-hidden rounded-xl border border-slate-200">
        <div ref={containerRef} className="h-full w-full" aria-label="Bản đồ nhiệt theo tọa độ" />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Ô có dưới {minDevices} thiết bị đã được ẩn. Kích thước vòng tròn tỷ lệ với số thiết bị.
      </p>
    </div>
  );
}
