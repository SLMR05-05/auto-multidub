'use client';

import { useVisitorTranslation, useVisitorDocumentLanguage } from '@/hooks/useVisitorTranslation';
import { VisitorCatalogProvider } from '@/components/visitor/VisitorCatalog';
import VisitorHeader from '@/components/visitor/VisitorHeader';
import VisitorNavbar from '@/components/visitor/VisitorNavbar';
import MiniPlayer from '@/components/visitor/MiniPlayer';
import FloatingMic from '@/components/visitor/FloatingMic';
import DevicePresenceTracker from '@/components/visitor/DevicePresenceTracker';
import TrackingSessionTracker from '@/components/visitor/TrackingSessionTracker';
import AuthHydrator from '@/components/AuthHydrator';
import SwRegister from '@/components/SwRegister';

export default function VisitorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useVisitorTranslation();
  useVisitorDocumentLanguage();
  return (
    <div className="visitor-shell flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t("Bỏ qua điều hướng, đến nội dung")}
      </a>
      <AuthHydrator />
      <SwRegister />
      <DevicePresenceTracker />
      <TrackingSessionTracker />
      <VisitorHeader />
      <main id="main-content" className="flex-1">
        <VisitorCatalogProvider>{children}</VisitorCatalogProvider>
      </main>
      <MiniPlayer />
      <FloatingMic />
      <div className="md:hidden">
        <VisitorNavbar />
      </div>
    </div>
  );
}
