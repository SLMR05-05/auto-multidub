'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { logoutCms } from '@/services/cms';
import { ExternalLink, Send, ShieldCheck } from 'lucide-react';

export default function CmsHeader() {
  const router = useRouter();
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
      <div className="hidden min-w-0 items-center gap-3 xl:flex">
        <span className="flex items-center gap-1.5 truncate rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" />
          Hệ thống Thuyết minh &amp; AI Voice Assistant v2.0
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Quick link to Visitor Web App */}
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Mở giao diện Du khách"
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span className="hidden xl:inline">Mở giao diện Du khách</span>
        </Link>

        {/* Quick Publish Gate CTA */}
        <Link
          href="/cms/publish"
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 active:scale-95"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">Xuất bản dữ liệu</span>
        </Link>

        <button type="button" className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          onClick={async () => { await logoutCms(); router.replace('/cms/login'); }}>
          Đăng xuất
        </button>

      </div>
    </header>
  );
}
