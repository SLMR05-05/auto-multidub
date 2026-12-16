'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Map, List, QrCode, Sparkles, Compass } from 'lucide-react';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';
import type { VisitorKey } from '@/lib/i18n';

const navItems: Array<{
  labelKey: VisitorKey;
  href: string;
  icon: typeof Map;
  highlight?: boolean;
  ariaKey?: VisitorKey;
}> = [
  { labelKey: 'navMap', href: '/', icon: Map },
  { labelKey: 'navPoisShort', href: '/list', icon: List },
  { labelKey: 'navQr', href: '/qr', icon: QrCode, highlight: true },
  { labelKey: 'navAssistant', href: '/assistant', icon: Sparkles, ariaKey: 'navAssistantFull' },
  { labelKey: 'navTours', href: '/tours', icon: Compass },
];

export default function VisitorNavbar() {
  const pathname = usePathname();
  const { t } = useVisitorI18n();
  const activeFor = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || (href === '/list' && pathname.startsWith('/poi'));

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-[#fbf8f1]/95 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-18px_rgba(33,30,24,.45)] backdrop-blur-xl"
      aria-label={t('navMainAria')}
    >
      <div className="mx-auto flex max-w-md items-end justify-around">
        {navItems.map((item) => {
          const active = activeFor(item.href);
          const Icon = item.icon;
          const label = t(item.labelKey);

          if (item.highlight) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group relative -top-4 flex min-w-0 flex-1 flex-col items-center"
                aria-current={active ? 'page' : undefined}
                aria-label={label}
              >
                <span className="grid h-12 w-12 place-items-center rounded-full border-4 border-[#fbf8f1] bg-emerald-700 text-white shadow-lift transition-transform group-active:scale-95">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-0.5 flex min-h-[16px] items-center whitespace-nowrap text-[11px] font-bold text-emerald-800">
                  {label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.ariaKey ? t(item.ariaKey) : undefined}
              className={`flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 transition-colors ${
                active ? 'bg-emerald-50 font-bold text-emerald-800' : 'text-slate-500 hover:text-slate-900'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : 'stroke-2'}`} aria-hidden="true" />
              <span className="whitespace-nowrap text-[11px] leading-tight tracking-tight">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
