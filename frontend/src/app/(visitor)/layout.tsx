import { VisitorCatalogProvider } from '@/components/visitor/VisitorCatalog';
import VisitorHeader from '@/components/visitor/VisitorHeader';
import VisitorNavbar from '@/components/visitor/VisitorNavbar';
import MiniPlayer from '@/components/visitor/MiniPlayer';
import FloatingMic from '@/components/visitor/FloatingMic';
import DevicePresenceTracker from '@/components/visitor/DevicePresenceTracker';
import TrackingSessionTracker from '@/components/visitor/TrackingSessionTracker';
import AuthHydrator from '@/components/AuthHydrator';
import SwRegister from '@/components/SwRegister';
import VisitorSkipLink from '@/components/visitor/VisitorSkipLink';

export default function VisitorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="visitor-shell flex min-h-screen flex-col">
      <VisitorSkipLink />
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
