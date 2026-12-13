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
  return (
    <div className="flex flex-col min-h-screen bg-slate-100">
      <AuthHydrator />
      <SwRegister />
      <DevicePresenceTracker />
      <TrackingSessionTracker />
      <VisitorHeader />
      <VisitorCatalogProvider>
        <main className="flex-1">{children}</main>
        <MiniPlayer />
      </VisitorCatalogProvider>
      <FloatingMic />
      {/* Mobile-only Bottom Navigation Bar */}
      <div className="md:hidden">
        <VisitorNavbar />
      </div>
    </div>
  );
}
