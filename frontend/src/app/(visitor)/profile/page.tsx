'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import * as auth from '@/services/auth';

export default function ProfilePage() {
  const t = useVisitorTranslation();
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
    return <p className="p-6 text-sm text-slate-500">{t("Đang tải hồ sơ…")}</p>;
  }
  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-2xl space-y-4 rounded-2xl bg-white p-6 shadow-sm border">
        <h1 className="text-xl font-bold text-slate-900">{t("Hồ sơ du khách")}</h1>
        <p className="text-sm text-slate-600">{user.fullName}</p>
        <p className="text-sm text-slate-500">{user.email}</p>
        <p className="text-xs text-slate-400">{t("Vai trò:")} {user.role === 'USER' ? t('Du khách') : user.role}</p>

        <section className="pt-4">
          <h2 className="text-sm font-bold text-slate-800 mb-2">{t("Lịch sử tham quan")}</h2>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">{t("Chưa có lượt nghe nào.")}</p>
          ) : (
            <ul className="space-y-1 text-xs">
              {history.slice(0, 20).map((h) => (
                <li key={h.id} className="flex justify-between border-b py-1">
                  <span>POI #{h.poiId} · {h.triggerType === 'MANUAL' ? t('Phát thủ công') : h.triggerType} · {h.languageCode}</span>
                  <span className="text-slate-400">{h.listenedSeconds}s</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex gap-2 pt-4">
          <button onClick={() => void logout()} className="rounded-xl border px-4 py-2 text-sm font-semibold">{t("Đăng xuất")}</button>
          <button onClick={() => { if (confirm(t("Xóa tài khoản?"))) void deleteAccount().then(() => router.replace('/')); }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">{t("Xóa tài khoản")}</button>
        </div>
      </div>
    </div>
  );
}