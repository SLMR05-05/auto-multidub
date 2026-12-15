'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguageStore } from '@/stores/languageStore';
import {
  Compass,
  Map,
  List,
  QrCode,
  Sparkles,
  Settings,
  Download,
  ChevronDown,
  Globe,
  MoreHorizontal,
} from 'lucide-react';

const primaryNavLinks = [
  { label: 'Bản đồ', shortLabel: 'Bản đồ', href: '/', icon: Map },
  { label: 'Điểm thuyết minh', shortLabel: 'Địa điểm', href: '/list', icon: List },
  { label: 'Tuyến Tour', shortLabel: 'Tour', href: '/tours', icon: Compass },
  { label: 'Trợ lý Voice AI', shortLabel: 'Trợ lý', href: '/assistant', icon: Sparkles, badge: 'AI' },
  { label: 'Quét QR', shortLabel: 'QR', href: '/qr', icon: QrCode },
];

const secondaryNavLinks = [
  { label: 'Tải Offline', href: '/offline', icon: Download },
  { label: 'Cài đặt', href: '/settings', icon: Settings },
];

export default function VisitorHeader() {
  const t = useVisitorTranslation();
  const pathname = usePathname();
  const { currentLang, languages, setLanguage } = useLanguageStore();
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const isMapHome = pathname === '/';

  useEffect(() => {
    setIsLangDropdownOpen(false);
    setIsMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsLangDropdownOpen(false);
      setIsMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentLangObj = languages.find((l) => l.code === currentLang) || languages[0];
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || (href === '/list' && pathname.startsWith('/poi'));

  return (
    <header
      className={`${isMapHome ? 'hidden md:block' : 'block'} sticky top-0 z-40 border-b border-slate-200/70 bg-[#fbf8f1]/90 backdrop-blur-xl`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5" aria-label={t("Auto-Narration — về bản đồ")}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-800 text-white shadow-sm transition-transform group-hover:-rotate-3 group-hover:scale-105">
            <Compass className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-extrabold tracking-tight text-slate-900">
              Auto-Narration
            </span>
            <span className="hidden truncate text-[12px] font-medium text-slate-500 xl:block">
              {t("Quận 4 · Khánh Hội — Vĩnh Hội — Xóm Chiếu")}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex" aria-label={t("Điều hướng chính")}>
          {primaryNavLinks.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-700' : 'text-slate-500'}`} aria-hidden="true" />
                <span>{t.known(item.shortLabel)}</span>
                {item.badge && (
                  <span className="ml-0.5 rounded-full bg-emerald-700 px-1.5 py-px text-[11px] font-bold uppercase tracking-wide text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {currentLang !== 'vi' && languages.some(l => l.code === 'vi' && l.isActive) && (
            <button
              type="button" lang="vi" aria-label="Tiếng Việt"
              className="rounded-xl bg-emerald-800/10 px-2.5 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-800/20"
              onClick={() => {
                setIsLangDropdownOpen(false);
                setIsMoreOpen(false);
                setLanguage('vi');
              }}
            >
              <span className="hidden lg:inline">Tiếng Việt</span>
              <span className="lg:hidden">VI</span>
            </button>
          )}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsLangDropdownOpen((open) => !open);
                setIsMoreOpen(false);
              }}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-white"
              title={t("Đổi ngôn ngữ thuyết minh")}
              aria-haspopup="listbox"
              aria-expanded={isLangDropdownOpen}
              aria-label={t("Chọn ngôn ngữ thuyết minh")}
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span className="hidden xl:inline">{currentLangObj?.nativeName || 'Tiếng Việt'}</span>
              <span className="xl:hidden uppercase">{currentLang || 'vi'}</span>
              <ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${isLangDropdownOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            {isLangDropdownOpen && (
              <div role="listbox" aria-label={t("Ngôn ngữ thuyết minh")} className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lift">
                <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {t("Ngôn ngữ thuyết minh")}
                </p>
                {languages.filter((l) => l.isActive).map((lang) => (
                  <button
                    type="button"
                    key={lang.code}
                    lang={lang.code}
                    role="option"
                    aria-selected={currentLang === lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setIsLangDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50 ${
                      currentLang === lang.code ? 'bg-emerald-50/70 font-bold text-emerald-800' : 'text-slate-700'
                    }`}
                  >
                    <span>{lang.nativeName}</span>
                    <span className="text-[11px] uppercase tracking-wide text-slate-500">{lang.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsMoreOpen((open) => !open);
                setIsLangDropdownOpen(false);
              }}
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-300 bg-white/80 text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900"
              aria-haspopup="menu"
              aria-expanded={isMoreOpen}
              aria-label={t("Thêm tùy chọn")}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>

            {isMoreOpen && (
              <div className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lift" role="menu">
                {secondaryNavLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      role="menuitem"
                    >
                      <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      {t.known(item.label)}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
