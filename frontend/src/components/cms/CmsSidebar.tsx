'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Compass, X } from 'lucide-react';
import { logoutCms, readCmsSession } from '@/services/cms';
import type { Role } from '@/types';
import {
  LayoutDashboard,
  Flame,
  MapPin,
  Globe,
  Languages,
  Volume2,
  Bus,
  QrCode,
  Send,
  Users,
  LogOut,
  Smartphone,
  Settings,
  Radio,
  Route,
  Bot,
} from 'lucide-react';

export default function CmsSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = readCmsSession();
  const role: Role = session?.role ?? 'ADMIN';
  const canManageContent: Role[] = ['ADMIN', 'EDITOR'];
  const canViewAnalytics: Role[] = ['ADMIN', 'ANALYST'];
  const canViewDevices: Role[] = ['ADMIN', 'ANALYST', 'EDITOR'];

  const menuSections = [
    {
      title: 'Tổng quan & báo cáo',
      items: [
        { label: 'Bảng điều khiển', href: '/cms/dashboard', icon: LayoutDashboard, roles: canViewAnalytics },
        { label: 'Bản đồ nhiệt', href: '/cms/analytics/heatmap', icon: Flame, roles: canViewAnalytics },
        { label: 'Thiết bị truy cập', href: '/cms/devices', icon: Smartphone, roles: canViewDevices },
        { label: 'Nhật ký phát', href: '/cms/playback-logs', icon: Radio, roles: canViewAnalytics },
      ],
    },
    {
      title: 'Nội dung POI',
      items: [
        { label: 'Điểm thuyết minh', href: '/cms/poi', icon: MapPin, roles: canManageContent },
        { label: 'Danh mục ngôn ngữ', href: '/cms/languages', icon: Globe, roles: canManageContent },
        { label: 'Ma trận bản dịch', href: '/cms/translations/matrix', icon: Languages, roles: canManageContent },
        { label: 'Kho audio & TTS', href: '/cms/audio', icon: Volume2, roles: canManageContent },
        { label: 'Tuyến tour tham quan', href: '/cms/tours', icon: Route, roles: canManageContent },
      ],
    },
    {
      title: 'Hiện trường & vận hành',
      items: [
        { label: 'Phường & trạm xe buýt', href: '/cms/bus-stops', icon: Bus, roles: canManageContent },
        { label: 'Mã QR hiện trường', href: '/cms/qr-codes', icon: QrCode, roles: canManageContent },
        { label: 'Xuất bản & gói offline', href: '/cms/publish', icon: Send, roles: canManageContent },
      ],
    },
    {
      title: 'Hệ thống',
      items: [
        { label: 'Tài khoản & audit log', href: '/cms/users', icon: Users, roles: ['ADMIN'] as Role[] },
        { label: 'Nhà cung cấp AI', href: '/cms/ai-providers', icon: Bot, roles: ['ADMIN'] as Role[] },
        { label: 'Cài đặt hệ thống', href: '/cms/settings', icon: Settings, roles: ['ADMIN'] as Role[] },
      ],
    },
  ].map((section) => ({ ...section, items: section.items.filter((item) => item.roles.includes(role)) }))
    .filter((section) => section.items.length > 0);

  const displayName = session?.fullName || session?.email || 'Administrator';
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const activeFor = (href: string) => pathname === href || (href !== '/cms/dashboard' && pathname.startsWith(`${href}/`));

  return (
    <aside
      id="cms-sidebar"
      className={`fixed inset-y-0 left-0 z-50 flex w-[17rem] shrink-0 select-none flex-col border-r border-white/10 bg-[#12231e] text-white/65 transition-transform duration-200 md:static md:z-auto md:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500 text-[#0d1f1a]">
          <Compass className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <span className="block truncate text-sm font-extrabold leading-tight text-white">Auto-Narration</span>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
            CMS · Quận 4
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng menu quản trị"
          className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white md:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto p-3" aria-label="Điều hướng quản trị">
        {menuSections.map((section) => (
          <div key={section.title}>
            <span className="mb-1.5 block px-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">
              {section.title}
            </span>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = activeFor(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12px] font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-600 font-bold text-white'
                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-white/35'}`} aria-hidden="true" />
                    <span className="flex-1 truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-[12px] font-bold text-emerald-300">
              {initials || 'AD'}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <span className="font-mono text-[11px] text-emerald-300/80">ROLE_{role}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logoutCms();
              onClose();
              router.replace('/cms/login');
            }}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/40 transition-colors hover:bg-white/10 hover:text-rose-300"
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
