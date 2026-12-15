'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useRef } from 'react';
import type { Poi } from '@/types';
import { X } from 'lucide-react';

export default function TourRouteMap({ name, stops, onClose }: { name: string; stops: Poi[]; onClose: () => void }) {
  const t = useVisitorTranslation();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: any = null;
    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    void import('leaflet').then((L) => {
      if (cancelled || !containerRef.current) return;
      map = L.map(containerRef.current, { zoomControl: true });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        subdomains: 'abc',
        maxZoom: 19,
      }).addTo(map);
      const latLngs = stops.map((poi) => [poi.latitude, poi.longitude] as [number, number]);
      if (latLngs.length > 1) {
        L.polyline(latLngs, { color: '#059669', weight: 4, opacity: 0.85 }).addTo(map);
      }
      stops.forEach((poi, index) => {
        L.marker([poi.latitude, poi.longitude], {
          icon: L.divIcon({
            className: '',
            html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#059669;color:#fff;font-weight:700;font-size:12px;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)">${index + 1}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        }).addTo(map).bindPopup(poi.name);
      });
      if (latLngs.length > 0) map.fitBounds(latLngs, { padding: [32, 32] });
      else map.setView([10.764, 106.703], 14);
      resizeTimer = setTimeout(() => { if (!cancelled) map?.invalidateSize(); }, 100);
    });
    return () => {
      cancelled = true;
      if (resizeTimer) clearTimeout(resizeTimer);
      if (map) map.remove();
    };
  }, [stops]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-sm font-bold text-slate-900">{t("Lộ trình:")} {name}</h2>
          <button onClick={onClose} aria-label={t("Đóng")} className="rounded-lg p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div ref={containerRef} className="h-[60vh] w-full" />
      </div>
    </div>
  );
}
