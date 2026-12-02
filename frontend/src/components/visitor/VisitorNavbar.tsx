'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Map, List, QrCode, Sparkles, Compass, Settings } from 'lucide-react';

export default function VisitorNavbar() {
  const pathname = usePathname();

  const navItems: Array<{ label: string; href: string; icon: typeof Map; highlight?: boolean; ariaLabel?: string }> = [
    { label: 'Bản đồ', href: '/', icon: Map },
    { label: 'Địa điểm', href: '/list', icon: List },
    { label: 'Quét QR', href: '/qr', icon: QrCode, highlight: true },
    { label: 'Trợ lý', href: '/assistant', icon: Sparkles, ariaLabel: 'Trợ lý AI' },
    { label: 'Tours', href: '/tours', icon: Compass },
    { label: 'Cài đặt', href: '/settings', icon: Settings },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] shadow-lg backdrop-blur-md"
      role="navigation"
      aria-label="Điều hướng chính"
    >
      <div className="mx-auto flex max-w-md items-end justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          if (item.highlight) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative -top-4 flex min-w-0 flex-1 flex-col items-center group"
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="w-12 h-12 p-3 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-500/30 transition-transform group-active:scale-95">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <span className="mt-0.5 flex min-h-[16px] items-center whitespace-nowrap text-[9px] font-semibold text-emerald-800">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.ariaLabel}
              className={`flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 transition-colors ${
                isActive ? 'bg-emerald-50 font-semibold text-emerald-700' : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} aria-hidden="true" />
              <span className="whitespace-nowrap text-[9px] leading-tight tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
