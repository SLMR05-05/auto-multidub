'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DEFAULT_VISITOR_LANGUAGES, useLanguageStore } from '@/stores/languageStore';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';
import type { VisitorKey } from '@/lib/i18n';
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
  UserRound,
} from 'lucide-react';

const primaryNavLinks: Array<{ labelKey: VisitorKey; shortKey: VisitorKey; href: string; icon: typeof Map; badge?: string }> = [
  { labelKey: 'navMap', shortKey: 'navMap', href: '/', icon: Map },
  { labelKey: 'navPois', shortKey: 'navPoisShort', href: '/list', icon: List },
  { labelKey: 'navToursFull', shortKey: 'navTours', href: '/tours', icon: Compass },
  { labelKey: 'navAssistantFull', shortKey: 'navAssistant', href: '/assistant', icon: Sparkles, badge: 'AI' },
  { labelKey: 'navQr', shortKey: 'navQr', href: '/qr', icon: QrCode },
];

const secondaryNavLinks: Array<{ labelKey: VisitorKey; href: string; icon: typeof Download }> = [
  { labelKey: 'navOffline', href: '/offline', icon: Download },
  { labelKey: 'navSettings', href: '/settings', icon: Settings },
  { labelKey: 'navProfile', href: '/profile', icon: UserRound },
];

export default function VisitorHeader() {
  const pathname = usePathname();
  const { currentLang, languages, setLanguage } = useLanguageStore();
  const { t } = useVisitorI18n();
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

  const activeLangs = languages.filter((l) => l.isActive);
  const langOptions = activeLangs.length > 0 ? activeLangs : DEFAULT_VISITOR_LANGUAGES;
  const currentLangObj = langOptions.find((l) => l.code === currentLang) || langOptions[0];
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || (href === '/list' && pathname.startsWith('/poi'));

  return (
    <header
      className={`${isMapHome ? 'hidden md:block' : 'block'} sticky top-0 z-40 border-b border-slate-200/70 bg-[#fbf8f1]/90 backdrop-blur-xl`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5" aria-label={t('navBrandAria')}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-800 text-white shadow-sm transition-transform group-hover:-rotate-3 group-hover:scale-105">
            <Compass className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-extrabold tracking-tight text-slate-900">
              Auto-Narration
            </span>
            <span className="hidden truncate text-[12px] font-medium text-slate-500 xl:block">
              {t('brandTagline')}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex" aria-label={t('navMainAria')}>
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
                <span>{t(item.shortKey)}</span>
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
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsLangDropdownOpen((open) => !open);
                setIsMoreOpen(false);
              }}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-white"
              title={t('langButtonTitle')}
              aria-haspopup="listbox"
              aria-expanded={isLangDropdownOpen}
              aria-label={t('langButtonAria')}
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span className="hidden xl:inline">{currentLangObj?.nativeName || 'Tiếng Việt'}</span>
              <span className="xl:hidden uppercase">{currentLang || 'vi'}</span>
              <ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${isLangDropdownOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            {isLangDropdownOpen && (
              <div className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lift">
                <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {t('langMenuTitle')}
                </p>
                {langOptions.map((lang) => (
                  <button
                    type="button"
                    key={lang.code}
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

          <Link
            href="/profile"
            className="hidden h-10 w-10 place-items-center rounded-xl border border-slate-300 bg-white/80 text-slate-600 transition-colors hover:border-slate-400 hover:text-emerald-800 lg:grid"
            aria-label={t('navProfileAria')}
            title={t('navProfileAria')}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
          </Link>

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
              aria-label={t('navMoreAria')}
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
                      {t(item.labelKey)}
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
