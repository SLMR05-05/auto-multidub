'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { History, LogOut, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import * as auth from '@/services/auth';

export default function ProfilePage() {
  const router = useRouter();
  const { user, status, hydrate, logout, deleteAccount } = useAuthStore();
  const [history, setHistory] = useState<auth.PlaybackHistoryItem[]>([]);

  useEffect(() => {
    if (status === 'idle') void hydrate();
  }, [status, hydrate]);

  useEffect(() => {
    if (status === 'anonymous') router.replace('/login?callbackUrl=/profile');
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      void auth.getHistory().then(setHistory).catch(() => setHistory([]));
    }
  }, [status]);

  if (status === 'loading' || status === 'idle') {
    return (
      <div className="min-h-screen bg-slate-50 px-4 pb-28 pt-6 md:p-6">
        <div className="mx-auto max-w-2xl animate-pulse space-y-4">
          <div className="h-36 rounded-3xl bg-white" />
          <div className="h-48 rounded-3xl bg-white" />
        </div>
        <p className="sr-only" role="status">Đang tải hồ sơ…</p>
      </div>
    );
  }
  if (!user) return null;

  const initials = (user.fullName || user.email)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 px-4 pb-28 pt-6 md:p-6">
      <div className="mx-auto max-w-2xl space-y-4">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-20 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-500" />
          <div className="px-6 pb-6">
            <div className="-mt-8 flex items-end justify-between gap-3">
              <div className="grid h-16 w-16 place-items-center rounded-2xl border-4 border-white bg-emerald-100 text-xl font-extrabold text-emerald-800 shadow-sm">
                {initials || 'UV'}
              </div>
              <span className="mb-1 flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" /> {user.role}
              </span>
            </div>
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">Hồ sơ du khách</h1>
            <p className="text-sm font-medium text-slate-700">{user.fullName}</p>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {user.email}
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <History className="h-4 w-4 text-emerald-600" aria-hidden="true" /> Lịch sử tham quan
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
              {history.length} lượt
            </span>
          </div>
          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center">
              <History className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-slate-500">Chưa có lượt nghe nào.</p>
              <p className="text-xs text-slate-400">Lịch sử sẽ xuất hiện sau khi bạn nghe thuyết minh tại một điểm.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {history.slice(0, 20).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">POI #{item.poiId ?? '—'}</p>
                    <p className="text-slate-400">
                      {item.triggerType} · {item.languageCode}
                      {item.startTime ? ` · ${new Date(item.startTime).toLocaleDateString('vi-VN')}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-600">
                    {item.listenedSeconds}s
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={() => void logout()}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Đăng xuất
          </button>
          <button
            onClick={() => { if (confirm('Xóa tài khoản?')) void deleteAccount().then(() => router.replace('/')); }}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Xóa tài khoản
          </button>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
          <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> Tài khoản dùng cho trải nghiệm du khách
        </p>
      </div>
    </div>
  );
}
