'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { logoutCms, readCmsSession } from '@/services/cms';
import type { Role } from '@/types';
import {
  LayoutDashboard,
  Flame,
  MapPin,
  Globe,
  Languages,
  Volume2,
  Compass,
  Bus,
  QrCode,
  Send,
  Users,
  LogOut,
  Sparkles,
  Smartphone,
  Settings,
  Radio,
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
      title: 'TỔNG QUAN & BÁO CÁO',
      items: [
        { label: 'Bảng điều khiển (Dashboard)', href: '/cms/dashboard', icon: LayoutDashboard, roles: canViewAnalytics },
        { label: 'Bản đồ nhiệt (Heatmap)', href: '/cms/analytics/heatmap', icon: Flame, roles: canViewAnalytics },
        { label: 'Thiết bị truy cập', href: '/cms/devices', icon: Smartphone, roles: canViewDevices },
        { label: 'Nhật ký phát', href: '/cms/playback-logs', icon: Radio, roles: canViewAnalytics },
      ],
    },
    {
      title: 'QUẢN TRỊ NỘI DUNG POI',
      items: [
        { label: 'Điểm thuyết minh (POI)', href: '/cms/poi', icon: MapPin, roles: canManageContent },
        { label: 'Danh mục Ngôn ngữ', href: '/cms/languages', icon: Globe, highlight: true, roles: canManageContent },
        { label: 'Ma trận bản dịch', href: '/cms/translations/matrix', icon: Languages, roles: canManageContent },
        { label: 'Kho Audio & TTS', href: '/cms/audio', icon: Volume2, roles: canManageContent },
        { label: 'Tuyến Tour tham quan', href: '/cms/tours', icon: Compass, roles: canManageContent },
      ],
    },
    {
      title: 'HIỆN TRƯỜNG & VẬN HÀNH',
      items: [
        { label: 'Phường & Trạm xe buýt', href: '/cms/bus-stops', icon: Bus, roles: canManageContent },
        { label: 'Mã QR hiện trường', href: '/cms/qr-codes', icon: QrCode, roles: canManageContent },
        { label: 'Xuất bản & Gói Offline', href: '/cms/publish', icon: Send, roles: canManageContent },
      ],
    },
    {
      title: 'HỆ THỐNG',
      items: [
        { label: 'Tài khoản & Audit Log', href: '/cms/users', icon: Users, roles: ['ADMIN'] as Role[] },
        { label: 'Cài đặt hệ thống', href: '/cms/settings', icon: Settings, roles: ['ADMIN'] as Role[] },
      ],
    },
  ].map((section) => ({ ...section, items: section.items.filter((item) => item.roles.includes(role)) }))
    .filter((section) => section.items.length > 0);

  const displayName = session?.fullName || session?.email || 'Administrator';
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <aside
      id="cms-sidebar"
      className={`fixed inset-y-0 left-0 z-50 w-64 bg-white text-slate-600 flex flex-col shrink-0 border-r border-slate-200 shadow-sm select-none transition-transform duration-200 md:static md:z-auto md:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-emerald-500/20">
          AD
        </div>
        <div>
          <span className="font-bold text-sm text-slate-900 leading-tight">Auto-Narration</span>
          <span className="text-[10px] text-emerald-600 font-semibold tracking-wider uppercase block">
            CMS Portal 2.0
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng menu quản trị"
          className="md:hidden ml-auto p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-5 scrollbar-thin">
        {menuSections.map((section, idx) => (
          <div key={idx}>
            <span className="text-[10px] font-bold text-slate-400 tracking-wider px-3 uppercase block mb-1.5">
              {section.title}
            </span>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                        : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.highlight && (
                      <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping" aria-hidden="true"></span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Current User Card & Logout */}
      <div className="p-3 border-t border-slate-200">
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
              {initials || 'AD'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{displayName}</p>
              <span className="text-[10px] text-emerald-600 font-mono">ROLE_{role}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logoutCms();
              onClose();
              router.replace('/cms/login');
            }}
            className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
