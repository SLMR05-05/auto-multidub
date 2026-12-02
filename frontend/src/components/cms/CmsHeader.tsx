'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { logoutCms } from '@/services/cms';
import { ChevronRight, ExternalLink, LogOut, Send } from 'lucide-react';

const PAGE_TITLES: Record<string, string> = {
  '/cms/dashboard': 'Bảng điều khiển',
  '/cms/analytics/heatmap': 'Bản đồ nhiệt',
  '/cms/devices': 'Thiết bị truy cập',
  '/cms/playback-logs': 'Nhật ký phát',
  '/cms/poi': 'Điểm thuyết minh',
  '/cms/languages': 'Danh mục ngôn ngữ',
  '/cms/translations/matrix': 'Ma trận bản dịch',
  '/cms/audio': 'Kho audio & TTS',
  '/cms/tours': 'Tuyến tour tham quan',
  '/cms/bus-stops': 'Phường & trạm xe buýt',
  '/cms/qr-codes': 'Mã QR hiện trường',
  '/cms/publish': 'Xuất bản & gói offline',
  '/cms/users': 'Tài khoản & audit log',
  '/cms/settings': 'Cài đặt hệ thống',
};

export default function CmsHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const title = pathname.startsWith('/cms/poi/editor')
    ? 'Soạn thảo POI'
    : PAGE_TITLES[pathname] ?? 'Quản trị';

  useEffect(() => {
    document.title = `${title} · Auto-Narration CMS`;
  }, [title]);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-[#fbf8f1]/90 px-4 backdrop-blur-xl lg:px-6">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          <span>CMS</span>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <span className="text-emerald-800">Quận 4</span>
        </div>
        <p className="truncate text-sm font-bold text-slate-900">{title}</p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Mở giao diện du khách"
          className="hidden items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 sm:flex"
        >
          <ExternalLink className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="hidden xl:inline">Giao diện du khách</span>
        </Link>

        <Link
          href="/cms/publish"
          className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">Xuất bản</span>
        </Link>

        <button
          type="button"
          className="grid h-9 w-9 place-items-center rounded-xl border border-slate-300 bg-white text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          title="Đăng xuất"
          aria-label="Đăng xuất"
          onClick={async () => { await logoutCms(); router.replace('/cms/login'); }}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
