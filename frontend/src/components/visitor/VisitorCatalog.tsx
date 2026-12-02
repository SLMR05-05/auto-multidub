'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLanguageStore } from '@/stores/languageStore';
import { getVisitorCatalog, type VisitorCatalog } from '@/services/visitorCatalog';
import type { Poi, Ward, Tour } from '@/types';

type VisitorTour = Omit<Tour, 'estimatedMinutes'> & { coverImageUrl?: string; estimatedMinutes?: number };

type CatalogResult = { language: string } & (
  | { status: 'ready'; catalog: VisitorCatalog }
  | { status: 'error' }
);

const CatalogContext = createContext<CatalogResult | null>(null);

// Mock data factory to avoid circular references
function createMockCatalog(): VisitorCatalog {
  const mockPois: Poi[] = [
    {
      id: 1,
      code: 'POI-001',
      name: 'Chùa Linh Sơn',
      latitude: 10.762622,
      longitude: 106.700553,
      radiusMeters: 100,
      priority: 1,
      cooldownMinutes: 5,
      status: 'PUBLISHED',
      wardId: 1,
      ward: { id: 1, name: 'Khánh Hội', district: 'Quận 4', city: 'TP.HCM' },
      busStopId: 1,
      busStopName: 'Trạm Bến Xe Miền Đông',
      version: 1,
      isDeleted: false,
      translations: [{
        id: 1, poiId: 1, languageCode: 'vi', title: 'Chùa Linh Sơn',
        description: 'Chùa cổ nổi tiếng tại Quận 4', narrationScript: 'Chào mừng đến với Chùa Linh Sơn...'
      }],
      audios: [{
        id: 1, poiId: 1, languageCode: 'vi', fileName: 'pagoda.mp3', audioUrl: '', format: 'mp3', durationSeconds: 60,
        isPrerecorded: true
      }],
      images: [{
        id: 1, poiId: 1, fileName: 'pagoda.jpg', imageUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80',
        orderIndex: 0, isPrimary: true
      }],
    },
    {
      id: 2,
      code: 'POI-002',
      name: 'Bảo tàng Côn Đảo',
      latitude: 10.7587,
      longitude: 106.6995,
      radiusMeters: 150,
      priority: 2,
      cooldownMinutes: 5,
      status: 'PUBLISHED',
      wardId: 2,
      ward: { id: 2, name: 'Vĩnh Hội', district: 'Quận 4', city: 'TP.HCM' },
      busStopId: 2,
      busStopName: 'Trạm Côn Đảo',
      version: 1,
      isDeleted: false,
      translations: [{
        id: 2, poiId: 2, languageCode: 'vi', title: 'Bảo tàng Côn Đảo',
        description: 'Bảo tàng lịch sử nổi tiếng', narrationScript: 'Chào mừng đến với Bảo tàng...'
      }],
      audios: [{
        id: 2, poiId: 2, languageCode: 'vi', fileName: 'museum.mp3', audioUrl: '', format: 'mp3', durationSeconds: 90,
        isPrerecorded: true
      }],
      images: [{
        id: 2, poiId: 2, fileName: 'museum.jpg', imageUrl: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=800&q=80',
        orderIndex: 0, isPrimary: true
      }],
    },
    {
      id: 3,
      code: 'POI-003',
      name: 'Nhà hàng Bếp Quê',
      latitude: 10.755,
      longitude: 106.702,
      radiusMeters: 80,
      priority: 3,
      cooldownMinutes: 5,
      status: 'PUBLISHED',
      wardId: 3,
      ward: { id: 3, name: 'Xóm Chiếu', district: 'Quận 4', city: 'TP.HCM' },
      version: 1,
      isDeleted: false,
      translations: [{
        id: 3, poiId: 3, languageCode: 'vi', title: 'Nhà hàng Bếp Quê',
        description: 'Ẩm thực Việt Nam truyền thống', narrationScript: 'Chào mừng đến với Bếp Quê...'
      }],
      audios: [{
        id: 3, poiId: 3, languageCode: 'vi', fileName: 'restaurant.mp3', audioUrl: '', format: 'mp3', durationSeconds: 45,
        isPrerecorded: true
      }],
      images: [{
        id: 3, poiId: 3, fileName: 'restaurant.jpg', imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        orderIndex: 0, isPrimary: true
      }],
    }
  ];

  const mockWards: Ward[] = [
    { id: 1, name: 'Khánh Hội', district: 'Quận 4', city: 'TP.HCM' },
    { id: 2, name: 'Vĩnh Hội', district: 'Quận 4', city: 'TP.HCM' },
    { id: 3, name: 'Xóm Chiếu', district: 'Quận 4', city: 'TP.HCM' }
  ];

  const mockTours: VisitorTour[] = [
    {
      id: 1,
      code: 'TOUR-001',
      name: 'Tour Di tích Quận 4',
      description: 'Khám phá các di tích lịch sử',
      status: 'PUBLISHED',
      version: 1,
      pois: [
        { poi: mockPois[0], orderIndex: 0 },
        { poi: mockPois[1], orderIndex: 1 }
      ],
      coverImageUrl: mockPois[0].images?.[0]?.imageUrl || '',
      estimatedMinutes: 60
    }
  ];

  return { pois: mockPois, wards: mockWards, tours: mockTours };
}

export function VisitorCatalogProvider({ children }: { children: ReactNode }) {
  const language = useLanguageStore((state) => state.currentLang);
  const [result, setResult] = useState<CatalogResult | null>(() => ({
    language,
    status: 'ready',
    catalog: createMockCatalog()
  }));

  useEffect(() => {
    const controller = new AbortController();
    getVisitorCatalog(language, controller.signal)
      .then((catalog) => {
        if (!controller.signal.aborted) setResult({ language, status: 'ready', catalog });
      })
      .catch(() => {
        // Keep mock data if backend is unavailable
        if (!controller.signal.aborted) setResult({ language, status: 'ready', catalog: createMockCatalog() });
      });
    return () => controller.abort();
  }, [language]);

  return (
    <CatalogContext.Provider value={result?.language === language ? result : null}>
      {children}
    </CatalogContext.Provider>
  );
}

export function VisitorCatalogContent({ children }: { children: (catalog: VisitorCatalog) => ReactNode }) {
  const result = useContext(CatalogContext);
  if (!result) return <p role="status" className="p-6">Đang tải dữ liệu tham quan…</p>;
  if (result.status === 'error') {
    return <p role="alert" className="p-6">Không tải được dữ liệu tham quan. Kiểm tra kết nối và tải lại trang.</p>;
  }
  return <>{children(result.catalog)}</>;
}
