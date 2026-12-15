'use client';

import { useVisitorTranslation, useVisitorDocumentLanguage } from '@/hooks/useVisitorTranslation';
import { useLanguageStore } from '@/stores/languageStore';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, MapPin, QrCode, Volume2 } from 'lucide-react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useVisitorTranslation();
  useVisitorDocumentLanguage();
  const loadLanguages = useLanguageStore(state => state.loadLanguages);
  useEffect(() => { void loadLanguages(); }, [loadLanguages]);
  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div className="mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <section className="visitor-hero relative hidden overflow-hidden rounded-3xl p-10 text-white shadow-lift lg:block">
          <div className="absolute -right-24 -top-20 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
          <div className="absolute -bottom-28 -left-16 h-80 w-80 rounded-full border border-white/10" aria-hidden="true" />

          <Link href="/" className="relative flex items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500 text-[#0d1f1a]">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight">Auto-Narration</span>
              <span className="block text-[12px] text-white/55">{t("Quận 4 · TP. Hồ Chí Minh")}</span>
            </span>
          </Link>

          <div className="relative mt-20 max-w-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-emerald-300">{t("Cẩm nang số")}</p>
            <p className="mt-3 font-display text-[2.75rem] font-semibold leading-[1.08]">
              {t("Mỗi con phố Quận 4, một câu chuyện.")}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-white/60">
              {t("Thuyết minh tự động theo GPS, mã QR và trợ lý Voice AI đa ngôn ngữ. Không cần tài khoản để bắt đầu.")}
            </p>
          </div>

          <ul className="relative mt-12 space-y-3 text-sm text-white/70">
            <li className="flex items-center gap-3"><MapPin className="h-4 w-4 text-emerald-300" aria-hidden="true" /> {t("Bản đồ 3 phường Khánh Hội, Vĩnh Hội, Xóm Chiếu")}</li>
            <li className="flex items-center gap-3"><Volume2 className="h-4 w-4 text-emerald-300" aria-hidden="true" /> {t("Nghe thuyết minh rảnh tay khi đi bộ")}</li>
            <li className="flex items-center gap-3"><QrCode className="h-4 w-4 text-emerald-300" aria-hidden="true" /> {t("Quét QR tại điểm để nghe ngay")}</li>
          </ul>
        </section>

        <main className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-800 text-white">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight text-slate-900">Auto-Narration</span>
              <span className="block text-[12px] text-slate-500">{t("Quận 4 · TP. Hồ Chí Minh")}</span>
            </span>
          </div>

          <section className="surface-card p-6 md:p-7">{children}</section>

          <Link
            href="/"
            className="mt-5 flex items-center justify-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-emerald-800"
          >
            {t("Tiếp tục không cần đăng nhập")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </main>
      </div>
    </div>
  );
}
