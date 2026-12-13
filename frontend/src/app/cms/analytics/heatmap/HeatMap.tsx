'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2 } from 'lucide-react';
import { DISTRICT_4, heat, RADIUS, type Spot } from './heat';

interface Props {
  center: typeof DISTRICT_4;
  spots: Spot[];
  unit: string;
  focus: Spot | null;
  onCenter: (center: typeof DISTRICT_4) => void;
}

function frame(map: L.Map, spots: Spot[], center: typeof DISTRICT_4) {
  if (spots.length) {
    map.fitBounds(spots.map(p => [p.latitude, p.longitude]), { maxZoom: 16.5, padding: [68, 80] });
  } else {
    map.fitBounds(L.latLng(center).toBounds(2 * RADIUS), { padding: [12, 12] });
  }
}

function icon(count: number, compact: boolean) {
  const { diameter, color } = heat(count);
  const label = document.createElement('span');
  label.className = 'relative flex items-center justify-center h-full text-sm font-extrabold text-slate-950';
  const glow = document.createElement('span');
  glow.className = 'absolute pointer-events-none rounded-full';
  glow.style.width = glow.style.height = diameter + 'px';
  glow.style.background = `radial-gradient(circle, ${color} 14%, ${color} 25%, #ffb20060 48%, #ffdc3200 71%)`;
  const value = document.createElement('span');
  value.className = 'relative min-w-6 rounded-full border-2 border-white px-1 text-center shadow-sm';
  value.style.backgroundColor = color;
  value.style.color = count > 1 ? '#fff' : '#422006';
  value.textContent = count.toLocaleString('vi-VN');
  if (compact) {
    glow.style.transform = 'scale(.38)';
    label.append(glow);
  } else {
    label.append(glow, value);
  }
  return L.divIcon({ html: label, className: 'heat-spot', iconSize: compact ? [12, 12] : [32, 32] });
}

export default function HeatMap({ center, spots, unit, focus, onCenter }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [tileError, setTileError] = useState(false);
  const [compact, setCompact] = useState(false);
  const [picking, setPicking] = useState(false);
  const framed = useRef(false);

  useEffect(() => {
    const el = host.current!;
    const view = L.map(el, { zoomSnap: .25, scrollWheelZoom: false, maxZoom: 19 });
    map.current = view;
    view.on('zoomend', () => setCompact(view.getZoom() < 14));
    view.getPane('tilePane')!.style.filter = 'saturate(.55) opacity(.8)';
    const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    });
    streets.once('tileerror', () => {
      if (map.current !== view) return;
      streets.remove();
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles © Esri, HERE, Garmin, USGS, NGA, METI, NPS, FAO, NOAA, GeoBase, IGN, Kadaster, Ordnance Survey, Esri Japan, METI, Esri China, OpenStreetMap contributors, GIS User Community',
        maxNativeZoom: 18, maxZoom: 19,
      }).on('tileerror', () => setTileError(true)).on('tileload', () => setTileError(false)).addTo(view);
    });
    streets.addTo(view);
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(view);
    const observer = new ResizeObserver(() => view.invalidateSize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      view.remove();
      map.current = null;
      framed.current = false;
    };
  }, []);

  useEffect(() => {
    const view = map.current!;
    const circle = L.circle(center, {
      radius: RADIUS, weight: 2, color: '#059669', dashArray: '7 6', fillOpacity: .035, interactive: false,
    }).addTo(view);
    const dot = L.circleMarker(center, { radius: 5, color: 'white', fillColor: '#059669', fillOpacity: 1, weight: 2 })
      .bindTooltip('Tâm bán kính 5 km').addTo(view);
    return () => { circle.remove(); dot.remove(); };
  }, [center]);

  useEffect(() => {
    const view = map.current!;
    if (!picking) return;
    view.getContainer().style.cursor = 'crosshair';
    const pick = (event: L.LeafletMouseEvent) => {
      onCenter(event.latlng.wrap());
      setPicking(false);
      view.fitBounds(event.latlng.toBounds(2 * RADIUS), { padding: [12, 12] });
    };
    view.on('click', pick);
    return () => { view.off('click', pick); view.getContainer().style.cursor = ''; };
  }, [picking, onCenter]);

  useEffect(() => {
    const view = map.current!;
    if (!framed.current) {
      frame(view, center === DISTRICT_4 ? spots : [], center);
      framed.current = true;
    }
    const layer = L.layerGroup().addTo(view);
    for (const spot of spots) {
      const title = spot.name + ' · ' + spot.count.toLocaleString('vi-VN') + ' ' + unit;
      const text = document.createElement('span');
      text.textContent = title;
      const marker = L.marker([spot.latitude, spot.longitude], {
        icon: icon(spot.count, compact), title, alt: title, zIndexOffset: Math.min(spot.count, 1000) * 32, riseOnHover: true, interactive: !picking,
      }).bindTooltip(text, { direction: 'top', offset: [0, -16] }).addTo(layer);
      marker.on('click', () => {
        if (compact) view.setView(marker.getLatLng(), 16);
        else marker.openTooltip();
      });
      if (!compact && focus?.id === spot.id) marker.openTooltip();
    }
    return () => { layer.remove(); };
  }, [spots, center, unit, focus, picking, compact]);

  useEffect(() => {
    if (focus) map.current!.setView([focus.latitude, focus.longitude], 16, { animate: false });
  }, [focus]);

  return (
    <div className="relative isolate h-[460px] overflow-hidden bg-slate-100">
      <div ref={host} aria-label="Bản đồ nhiệt trong bán kính 5 km" />
      <div className="absolute right-3 top-3 left-12 z-20 flex flex-wrap pointer-events-none [&>button]:pointer-events-auto justify-end gap-2 text-xs font-semibold">
        <button className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 shadow" onClick={() => frame(map.current!, spots, center)}>
          <Maximize2 size={14} /> Xem các điểm
        </button>
        <button className="rounded-lg bg-white px-3 py-2 shadow" onClick={() => frame(map.current!, [], center)}>Toàn vùng 5 km</button>
        <button aria-pressed={picking} className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-white shadow" onClick={() => setPicking(!picking)}>
          <Crosshair size={14} /> {picking ? 'Hủy chọn' : 'Đổi tâm'}
        </button>
      </div>
      {(picking || tileError) && <p className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white">
        {picking ? 'Bấm vào bản đồ để chọn tâm mới' : 'Không tải được một số ô bản đồ nền.'}
      </p>}
    </div>
  );
}
