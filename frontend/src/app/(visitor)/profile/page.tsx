'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { History, LogOut, Mail, ShieldCheck, Trash2, UserRound, ArrowRight, Sparkles, Heart, Download } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import * as auth from '@/services/auth';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';

export default function ProfilePage() {
  const router = useRouter();
  const { t, lang } = useVisitorI18n();
  const { user, status, hydrate, logout, deleteAccount } = useAuthStore();
  const [history, setHistory] = useState<auth.PlaybackHistoryItem[]>([]);

  useEffect(() => {
    if (status === 'idle') void hydrate();
  }, [status, hydrate]);

  useEffect(() => {
    if (status === 'authenticated') {
      void auth.getHistory().then(setHistory).catch(() => setHistory([]));
    }
  }, [status]);

  if (status === 'loading' || status === 'idle') {
    return (
      <div className="min-h-screen px-4 pb-28 pt-6 md:p-6">
        <div className="mx-auto max-w-2xl animate-pulse space-y-4">
          <div className="skeleton h-40 rounded-2xl" />
          <div className="skeleton h-48 rounded-2xl" />
        </div>
        <p className="sr-only" role="status">{t('profileLoading')}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen pb-28 pt-6 md:pt-10">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <header className="mb-6">
            <p className="eyebrow">
              <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
              {t('profileKicker')}
            </p>
            <h1 className="mt-2 font-display text-[2rem] font-semibold leading-tight tracking-tight text-slate-900 md:text-[2.6rem]">
              {t('profileGuestTitle')}
            </h1>
            <p className="page-lede mt-2 max-w-xl">
              {t('profileGuestDesc')}
            </p>
          </header>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="surface-card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold text-slate-900">{t('profileFullExp')}</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-2"><Heart className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('profileFeatFav')}</li>
                <li className="flex items-center gap-2"><Download className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('profileFeatOffline')}</li>
                <li className="flex items-center gap-2"><History className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('profileFeatHistory')}</li>
              </ul>
              <Link href="/" className="btn-primary mt-5 w-full">
                {t('profileContinue')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="surface-card flex flex-col p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-600">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold text-slate-900">{t('profileAccount')}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                {t('profileAccountDesc')}
              </p>
              <div className="mt-auto flex flex-col gap-2 pt-5">
                <Link href="/login?callbackUrl=/profile" className="btn-primary w-full">{t('profileLogin')}</Link>
                <Link href="/register" className="btn-secondary w-full">{t('profileRegister')}</Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  const initials = (user.fullName || user.email)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto max-w-2xl space-y-4 px-4 sm:px-6">
        <section className="surface-card overflow-hidden">
          <div className="visitor-hero h-24" />
          <div className="px-6 pb-6">
            <div className="-mt-9 flex items-end justify-between gap-3">
              <div className="grid h-16 w-16 place-items-center rounded-2xl border-4 border-white bg-emerald-100 text-xl font-extrabold text-emerald-900 shadow-sm">
                {initials || 'UV'}
              </div>
              <span className="mb-1 flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" /> {user.role}
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-semibold text-slate-900">{t('profileTitle')}</h1>
            <p className="text-sm font-medium text-slate-700">{user.fullName}</p>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {user.email}
            </p>
          </div>
        </section>

        <section className="surface-card p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <History className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t('profileHistory')}
            </h2>
            <span className="chip py-0.5">{t('profileVisits', { n: history.length })}</span>
          </div>
          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center">
              <History className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm text-slate-500">{t('profileNoHistory')}</p>
              <p className="text-xs text-slate-500">{t('profileNoHistoryDesc')}</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {history.slice(0, 20).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">POI #{item.poiId ?? '—'}</p>
                    <p className="text-slate-500">
                      {item.triggerType} · {item.languageCode}
                      {item.startTime ? ` · ${new Date(item.startTime).toLocaleDateString(lang)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-600">
                    {item.listenedSeconds}s
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => void logout().then(() => router.replace('/login?callbackUrl=/profile'))} className="btn-secondary flex-1">
            <LogOut className="h-4 w-4" aria-hidden="true" /> {t('profileLogout')}
          </button>
          <button
            type="button"
            onClick={() => { if (confirm(t('profileDeleteConfirm'))) void deleteAccount().then(() => router.replace('/login')); }}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> {t('profileDeleteAccount')}
          </button>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-[12px] text-slate-500">
          <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> {t('profileAccountNote')}
        </p>
      </div>
    </div>
  );
}
