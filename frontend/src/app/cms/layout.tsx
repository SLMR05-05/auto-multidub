'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu } from 'lucide-react';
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
    return <div className="min-h-screen bg-slate-100">{children}</div>;
  }

  if (!hasSession) return <p role="status" className="p-6">Đang kiểm tra phiên CMS…</p>;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Đóng menu quản trị"
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <CmsSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="md:hidden h-14 shrink-0 bg-white border-b border-slate-200 px-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Mở menu quản trị"
            aria-expanded={sidebarOpen}
            aria-controls="cms-sidebar"
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="font-bold text-sm text-slate-900">Auto-Narration CMS</span>
        </div>
        <div className="hidden md:block">
          <CmsHeader />
        </div>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
