'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Poi } from '@/types';
import {
  Navigation,
  Compass,
  Layers,
  Volume2,
  Info,
  AlertCircle,
  VolumeX,
  MapPin,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';

export interface VisitorLeafletMapProps {
  pois: Poi[];
  totalPois?: number;
  selectedPoi: Poi | null;
  onSelectPoi: (poi: Poi) => void;
  onPlayPoi: (poi: Poi) => void;
  userLocation: { lat: number; lng: number; accuracy?: number } | null;
  gpsStatus: 'INITIALIZING' | 'ACTIVE' | 'DENIED' | 'UNAVAILABLE' | 'TIMEOUT';
  gpsAccuracy?: number;
  onRecenter: () => void;
  audioUnlocked: boolean;
  onUnlockAudio: () => void;
}

type TileLayerType = 'streets' | 'dark' | 'satellite';

const TILE_SERVERS: Record<
  TileLayerType,
  { url: string; attribution: string; subdomains?: string[]; maxZoom?: number }
> = {
  streets: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 19,
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and GIS User Community',
    maxZoom: 19,
  },
};

export default function VisitorLeafletMap({
  pois,
  totalPois,
  selectedPoi,
  onSelectPoi,
  onPlayPoi,
  userLocation,
  gpsStatus,
  gpsAccuracy,
  onRecenter,
  audioUnlocked,
  onUnlockAudio,
}: VisitorLeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const markersRef = useRef<Map<number, any>>(new Map());
  const circlesRef = useRef<Map<number, any>>(new Map());
  const clusterGroupRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const accuracyCircleRef = useRef<any>(null);
  const hasFittedBoundsRef = useRef(false);

  const [activeLayer, setActiveLayer] = useState<TileLayerType>('streets');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [sheetDismissed, setSheetDismissed] = useState(false);
  const { t } = useVisitorI18n();

  useEffect(() => {
    setSheetDismissed(false);
  }, [selectedPoi?.id]);

  // Initialize Map
  useEffect(() => {
    let isMounted = true;
    if (typeof window === 'undefined' || !mapContainerRef.current) return;

    import('leaflet').then((L) => {
      if (!isMounted || !mapContainerRef.current || mapInstanceRef.current) return;

      // Fix default marker icon assets for Leaflet in Next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      // Default center: District 4, HCMC (10.764, 106.703)
      const initialLat = userLocation?.lat ?? 10.764;
      const initialLng = userLocation?.lng ?? 106.703;

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 16,
        zoomControl: false,
      });

      // Add zoom control top-right
      L.control.zoom({ position: 'topright' }).addTo(map);

      // Add Tile Layer
      const cfg = TILE_SERVERS[activeLayer];
      const tile = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        subdomains: cfg.subdomains || 'abc',
        maxZoom: cfg.maxZoom || 19,
      }).addTo(map);

      tileLayerRef.current = tile;
      mapInstanceRef.current = map;
      // Marker clustering (FR-MAP-02)
      const clusterGroup = (L as any).markerClusterGroup
        ? (L as any).markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 40 })
        : null;
      if (clusterGroup) {
        map.addLayer(clusterGroup);
        clusterGroupRef.current = clusterGroup;
      }
      setMapReady(true);

      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 100);
    });

    return () => {
      isMounted = false;
      setMapReady(false);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Switch Tile Layer
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    import('leaflet').then((L) => {
      if (tileLayerRef.current) {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
      }
      const cfg = TILE_SERVERS[activeLayer];
      const tile = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        subdomains: cfg.subdomains || 'abc',
        maxZoom: cfg.maxZoom || 19,
      }).addTo(mapInstanceRef.current);
      tileLayerRef.current = tile;
    });
  }, [activeLayer]);

  // Log verification table for POIs (Checklist Item 4)
  useEffect(() => {
    if (pois && pois.length > 0) {
      console.table(
        pois.map((poi) => ({
          id: poi.id,
          name: poi.name,
          latitude: poi.latitude,
          longitude: poi.longitude,
          radiusMeters: poi.radiusMeters,
          valid:
            Number.isFinite(poi.latitude) &&
            Number.isFinite(poi.longitude) &&
            poi.latitude >= -90 &&
            poi.latitude <= 90 &&
            poi.longitude >= -180 &&
            poi.longitude <= 180,
          inTargetDistrict4:
            poi.latitude >= 10.75 &&
            poi.latitude <= 10.78 &&
            poi.longitude >= 106.69 &&
            poi.longitude <= 106.72,
        }))
      );
    }
  }, [pois]);

  // Synchronize POI Markers & Geofence Circles
  useEffect(() => {
    if (!mapInstanceRef.current || !mapReady) return;

    Promise.all([import('leaflet'), import('leaflet.markercluster')]).then(([L]) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      // Determine nearest POI to the user for highlighting (FR-MAP-03)
      let nearestId: number | null = null;
      let nearestDistance = Number.POSITIVE_INFINITY;
      if (userLocation) {
        for (const p of pois) {
          const R = 6371000;
          const dLat = ((p.latitude - userLocation.lat) * Math.PI) / 180;
          const dLng = ((p.longitude - userLocation.lng) * Math.PI) / 180;
          const a = Math.sin(dLat / 2) ** 2 + Math.cos((userLocation.lat * Math.PI) / 180) * Math.cos((p.latitude * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
          const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          if (d < nearestDistance) { nearestDistance = d; nearestId = p.id; }
        }
      }

      const currentPoiIds = new Set(pois.map((p) => p.id));

      // Remove obsolete markers and circles
      const clusterGroup = clusterGroupRef.current;
      for (const [id, marker] of markersRef.current.entries()) {
        if (!currentPoiIds.has(id)) {
          (clusterGroup || map).removeLayer(marker);
          markersRef.current.delete(id);
        }
      }
      for (const [id, circle] of circlesRef.current.entries()) {
        if (!currentPoiIds.has(id)) {
          map.removeLayer(circle);
          circlesRef.current.delete(id);
        }
      }

      // Add or update POIs
      for (const poi of pois) {
        const isSelected = selectedPoi?.id === poi.id;
        const isNearest = nearestId === poi.id && !isSelected;
        const radius = poi.radiusMeters || 50;

        // Custom HTML Marker Icon
        const iconHtml = `
          <div class="relative group cursor-pointer flex flex-col items-center">
            <div class="w-8 h-8 rounded-full shadow-lg flex items-center justify-center transition ${
              isSelected
                ? 'bg-emerald-500 text-white scale-125 ring-4 ring-emerald-300/60'
                : isNearest
                  ? 'bg-amber-500 text-white scale-110 ring-2 ring-amber-300/60'
                  : 'bg-white text-emerald-700 hover:scale-110 border border-emerald-600'
            }">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/>
              </svg>
            </div>
            <div class="mt-1 whitespace-nowrap bg-slate-900/90 text-white text-[11px] font-semibold px-2 py-0.5 rounded shadow pointer-events-none border border-slate-700">
              ${poi.name.split('-')[0].trim()}${isNearest ? ' · ' + Math.round(nearestDistance) + 'm' : ''}
            </div>
          </div>
        `;

        const customIcon = L.divIcon({
          html: iconHtml,
          className: 'poi-custom-marker',
          iconSize: [32, 42],
          iconAnchor: [16, 21],
        });

        // 1. Marker
        let marker = markersRef.current.get(poi.id);
        if (!marker) {
          marker = L.marker([poi.latitude, poi.longitude], { icon: customIcon });
          (clusterGroup || map).addLayer(marker);
          markersRef.current.set(poi.id, marker);
        } else {
          marker.setLatLng([poi.latitude, poi.longitude]);
          marker.setIcon(customIcon);
        }
        // Refresh handler each render so a language switch selects the updated POI object.
        marker.off('click');
        marker.on('click', () => {
          setSheetDismissed(false);
          onSelectPoi(poi);
        });

        // 2. Geofence Circle (using actual radiusMeters in meters)
        let circle = circlesRef.current.get(poi.id);
        const circleOptions = {
          radius,
          color: isSelected ? '#10b981' : '#059669',
          fillColor: isSelected ? '#34d399' : '#10b981',
          fillOpacity: isSelected ? 0.25 : 0.12,
          weight: isSelected ? 2.5 : 1.5,
          dashArray: isSelected ? undefined : '4, 4',
        };

        if (!circle) {
          circle = L.circle([poi.latitude, poi.longitude], circleOptions).addTo(map);
          circlesRef.current.set(poi.id, circle);
        } else {
          circle.setLatLng([poi.latitude, poi.longitude]);
          circle.setRadius(radius);
          circle.setStyle(circleOptions);
        }
      }

      // Fit the initial viewport to every published POI configured in CMS.
      if (!hasFittedBoundsRef.current && pois.length > 0) {
        const validPoints = pois
          .filter((poi) => Number.isFinite(poi.latitude) && Number.isFinite(poi.longitude))
          .map((poi) => [poi.latitude, poi.longitude] as [number, number]);
        if (validPoints.length > 0) {
          map.fitBounds(L.latLngBounds(validPoints), { padding: [56, 56], maxZoom: 16 });
          hasFittedBoundsRef.current = true;
        }
      }
    });
  }, [pois, selectedPoi, onSelectPoi, mapReady, userLocation]);

  // Synchronize User Location Marker and Accuracy Circle
  useEffect(() => {
    if (!mapInstanceRef.current || !userLocation || !mapReady) return;

    import('leaflet').then((L) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      const userLatLng = [userLocation.lat, userLocation.lng] as [number, number];

      // User Marker
      const userIconHtml = `
        <div class="relative flex items-center justify-center">
          <span class="animate-ping absolute inline-flex h-7 w-7 rounded-full bg-sky-400 opacity-75"></span>
          <div class="w-5 h-5 rounded-full bg-sky-500 border-2 border-white shadow-md flex items-center justify-center">
            <div class="w-2 h-2 rounded-full bg-white"></div>
          </div>
        </div>
      `;

      const userIcon = L.divIcon({
        html: userIconHtml,
        className: 'user-gps-marker',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      if (!userMarkerRef.current) {
        userMarkerRef.current = L.marker(userLatLng, { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng(userLatLng);
        userMarkerRef.current.setIcon(userIcon);
      }

      // Accuracy Circle
      const acc = userLocation.accuracy ?? gpsAccuracy ?? 0;
      if (acc > 0 && acc <= 200) {
        if (!accuracyCircleRef.current) {
          accuracyCircleRef.current = L.circle(userLatLng, {
            radius: acc,
            color: '#38bdf8',
            fillColor: '#38bdf8',
            fillOpacity: 0.1,
            weight: 1,
            interactive: false,
          }).addTo(map);
        } else {
          accuracyCircleRef.current.setLatLng(userLatLng);
          accuracyCircleRef.current.setRadius(acc);
        }
      } else if (accuracyCircleRef.current) {
        map.removeLayer(accuracyCircleRef.current);
        accuracyCircleRef.current = null;
      }
    });
  }, [userLocation, gpsAccuracy, mapReady]);

  // Pan to user location when requested
  const handleRecenter = useCallback(() => {
    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 17, { duration: 1.2 });
    }
    onRecenter();
  }, [userLocation, onRecenter]);

  return (
    <div className="relative w-full h-[calc(100dvh-7.5rem)] md:h-full bg-slate-900 overflow-hidden select-none">
      {/* Leaflet DOM Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Floating Controls */}
      <div className="absolute top-3 left-3 right-14 z-20 flex items-start justify-between pointer-events-none gap-2">
        <div className="flex flex-col items-start gap-2">
          {/* GPS Status Badge */}
          <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700 text-white rounded-xl px-3 py-1.5 shadow pointer-events-auto flex items-center gap-2 text-xs">
            {gpsStatus === 'ACTIVE' && (
              <>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></div>
                <span className="font-medium text-emerald-400">{t('mapGpsReady')}</span>
                {gpsAccuracy && (
                  <span className="text-[11px] text-slate-300">
                    (±{Math.round(gpsAccuracy)}m)
                  </span>
                )}
              </>
            )}
            {gpsStatus === 'INITIALIZING' && (
              <>
                <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></div>
                <span className="font-medium text-amber-300">{t('mapGpsInitializing')}</span>
              </>
            )}
            {(gpsStatus === 'DENIED' || gpsStatus === 'UNAVAILABLE' || gpsStatus === 'TIMEOUT') && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                <span className="font-medium text-rose-300">
                  {gpsStatus === 'DENIED' ? t('mapGpsDenied') : t('mapGpsUnavailable')}
                </span>
              </>
            )}
          </div>

          {/* Total POIs published from CMS (not tied to any tour). */}
          <div
            className="bg-slate-900/90 backdrop-blur-md border border-slate-700 text-white rounded-xl px-3 py-1.5 shadow pointer-events-auto flex items-center gap-1.5 text-xs"
            aria-label={t('mapPoisCountAria', { n: totalPois ?? pois.length })}
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span className="font-semibold">{t('mapPoisCount', { n: totalPois ?? pois.length })}</span>
          </div>
        </div>

        {/* Audio Autoplay Unlock Badge */}
        {!audioUnlocked && (
          <button
            onClick={onUnlockAudio}
            aria-label={t('mapUnlockAudio')}
            className="pointer-events-auto bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-2.5 sm:px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-lg active:scale-95 transition"
            title={t('mapUnlockAudioTitle')}
          >
            <Volume2 className="w-4 h-4 animate-bounce" aria-hidden="true" />
            <span className="hidden sm:inline">{t('mapUnlockAudio')}</span>
          </button>
        )}
      </div>

      {/* Layer Switcher & Recenter Controls (Bottom-Right / Floating) */}
      <div className="absolute right-3 bottom-24 md:bottom-6 z-20 flex flex-col gap-2 pointer-events-auto">
        <button
          onClick={handleRecenter}
          className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-md transition hover:bg-slate-50 active:scale-95"
          title={t('mapRecenter')}
          aria-label={t('mapRecenter')}
        >
          <Navigation className="h-5 w-5 fill-emerald-100 text-emerald-700" aria-hidden="true" />
        </button>

        <div className="relative">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-md transition hover:bg-slate-50 active:scale-95"
            title={t('mapChangeLayer')}
            aria-label={t('mapChangeLayer')}
            aria-expanded={showLayerMenu}
          >
            <Layers className="w-5 h-5 text-slate-700" />
          </button>

          {showLayerMenu && (
            <div className="absolute right-12 bottom-0 bg-slate-900 border border-slate-700 text-white rounded-xl shadow-2xl p-2 w-36 flex flex-col gap-1 text-xs">
              <button
                onClick={() => {
                  setActiveLayer('streets');
                  setShowLayerMenu(false);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                  activeLayer === 'streets'
                    ? 'bg-emerald-600 font-bold text-white'
                    : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                {t('mapLayerStreets')}
              </button>
              <button
                onClick={() => {
                  setActiveLayer('dark');
                  setShowLayerMenu(false);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                  activeLayer === 'dark'
                    ? 'bg-emerald-600 font-bold text-white'
                    : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                {t('mapLayerDark')}
              </button>
              <button
                onClick={() => {
                  setActiveLayer('satellite');
                  setShowLayerMenu(false);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                  activeLayer === 'satellite'
                    ? 'bg-emerald-600 font-bold text-white'
                    : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                {t('mapLayerSatellite')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Modal for Selected POI */}
      {selectedPoi && !sheetDismissed && (
        <div className="md:hidden absolute bottom-20 left-3 right-3 z-30 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
          <button
            type="button"
            onClick={() => setSheetDismissed(true)}
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
            aria-label={t('mapSheetClose')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-start gap-3">
            <img
              src={selectedPoi.images?.[0]?.imageUrl || '/images/poi-placeholder.svg'}
              alt={selectedPoi.name}
              width="80"
              height="80"
              loading="lazy"
              className="h-20 w-20 shrink-0 rounded-xl object-cover shadow-sm"
            />

            <div className="min-w-0 flex-1 pr-7">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] font-bold text-emerald-800">
                  {selectedPoi.ward?.name || t('district4')}
                </span>
                <span className="text-xs text-slate-500">
                  {t('commonRadius', { n: selectedPoi.radiusMeters || 50 })}
                </span>
              </div>
              <h3 className="line-clamp-1 text-sm font-bold leading-snug text-slate-900">
                {selectedPoi.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                {selectedPoi.translations?.[0]?.description || t('commonNoDesc')}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
            <button
              onClick={() => onPlayPoi(selectedPoi)}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-95"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              {t('mapListen')}
            </button>

            <Link
              href={`/poi/${selectedPoi.id}`}
              className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              {t('mapDetails')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
