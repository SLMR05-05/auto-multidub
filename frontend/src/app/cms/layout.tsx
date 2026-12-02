'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Compass, Menu } from 'lucide-react';
import { readCmsSession, clearCmsSession, canAccessCmsPath, CMS_HOME } from '@/services/cms';
import CmsSidebar from '@/components/cms/CmsSidebar';
import CmsHeader from '@/components/cms/CmsHeader';

export default function CmsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/cms/login';
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const hasSession = mounted && !isLoginPage && Boolean(readCmsSession());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isLoginPage) return;
    const session = readCmsSession();
    if (session && !canAccessCmsPath(session.role, pathname)) {
      router.replace(CMS_HOME[session.role]);
    }
  }, [mounted, isLoginPage, pathname, router]);

  useEffect(() => {
    const onExpired = () => router.replace('/cms/login');
    window.addEventListener('cms-session-expired', onExpired);
    return () => window.removeEventListener('cms-session-expired', onExpired);
  }, [router]);

  useEffect(() => {
    if (!mounted) return;
    const session = readCmsSession();
    if (!session?.expiresAt) return;
    const remaining = session.expiresAt - Date.now();
    if (remaining <= 0) {
      clearCmsSession();
      router.replace('/cms/login');
      return;
    }
    const timer = window.setTimeout(() => {
      clearCmsSession();
      router.replace('/cms/login');
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [mounted, pathname, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (mounted && !isLoginPage && !hasSession) {
      router.replace('/cms/login');
    }
  }, [mounted, isLoginPage, hasSession, router]);

  if (isLoginPage) {
    return <div className="min-h-screen bg-[#f7f4ec]">{children}</div>;
  }

  if (!hasSession) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f7f4ec]" role="status">
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" aria-hidden="true" />
          Đang kiểm tra phiên CMS…
        </p>
      </div>
    );
  }

  return (
    <div className="cms-shell flex h-screen overflow-hidden">
      <a
        href="#cms-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Bỏ qua điều hướng, đến nội dung
      </a>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Đóng menu quản trị"
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <CmsSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-[#fbf8f1] px-3 md:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Mở menu quản trị"
            aria-expanded={sidebarOpen}
            aria-controls="cms-sidebar"
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-700 text-white">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            Auto-Narration CMS
          </span>
        </div>
        <div className="hidden md:block">
          <CmsHeader />
        </div>
        <main id="cms-main" className="flex-1 overflow-y-auto p-4 md:p-6 xl:p-8">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
