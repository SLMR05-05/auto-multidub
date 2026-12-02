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
      const center = cells.length
        ? [cells.reduce((sum, cell) => sum + cell.latitude, 0) / cells.length,
           cells.reduce((sum, cell) => sum + cell.longitude, 0) / cells.length] as [number, number]
        : [10.7626, 106.7045] as [number, number];
      map = L.map(containerRef.current, { zoomControl: true }).setView(center, 14);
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
      <div ref={containerRef} className="h-[360px] w-full rounded-xl border border-slate-200" aria-label="Bản đồ nhiệt theo tọa độ" />
      <p className="mt-2 text-xs text-slate-500">
        Ô có dưới {minDevices} thiết bị đã được ẩn. Kích thước vòng tròn tỷ lệ với số thiết bị.
      </p>
    </div>
  );
}
