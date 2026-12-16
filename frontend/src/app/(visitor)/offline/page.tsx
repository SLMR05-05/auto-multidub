'use client';

import { useEffect } from 'react';
import { CheckCircle2, Download, Loader2, PackageOpen, Trash2, HardDriveDownload } from 'lucide-react';
import { useOfflineStore } from '@/stores/offlineStore';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';

export default function OfflineCenterPage() {
  const { t, lang } = useVisitorI18n();
  const { packages, downloaded, downloading, loading, load, download, remove } = useOfflineStore();

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <header className="rise-in mb-6">
          <p className="eyebrow">
            <HardDriveDownload className="h-3.5 w-3.5" aria-hidden="true" />
            {t('offlineKicker')}
          </p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold leading-tight tracking-tight text-slate-900 md:text-[2.6rem]">
            {t('offlineTitle')}
          </h1>
          <p className="page-lede mt-2 max-w-xl">
            {t('offlineLede')}
          </p>
        </header>

        {loading && (
          <p className="mb-4 flex items-center gap-2 text-sm text-slate-500" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t('offlineLoading')}
          </p>
        )}

        <ul className="space-y-3">
          {packages.map((pkg) => {
            const isDownloaded = Boolean(downloaded[pkg.id]);
            const progress = downloading[pkg.id];
            return (
              <li key={pkg.id} className="surface-card p-4 transition-shadow hover:shadow-lift md:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">{pkg.name}</p>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                        {pkg.languageCode}
                      </span>
                      {isDownloaded && (
                        <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> {t('offlineDownloaded')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {t('offlineMeta', {
                        pois: pkg.poiCount,
                        size: (pkg.sizeBytes / 1048576).toFixed(1),
                        version: pkg.dataVersion,
                      })}
                    </p>
                    {pkg.checksumSha256 && (
                      <p className="font-mono text-[11px] text-slate-500">SHA-256 {pkg.checksumSha256.slice(0, 12)}…</p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    {isDownloaded ? (
                      <button
                        type="button"
                        onClick={() => void remove(pkg.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('offlineDelete')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void download(pkg)}
                        disabled={progress !== undefined}
                        className="btn-primary min-h-[40px] px-3.5 text-xs"
                      >
                        {progress !== undefined ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {progress !== undefined ? t('offlineDownloading', { p: progress }) : t('offlineDownload')}
                      </button>
                    )}
                  </div>
                </div>

                {progress !== undefined && (
                  <div
                    className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={t('offlineProgressAria', { name: pkg.name })}
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="h-full rounded-full bg-emerald-700 transition" style={{ width: `${progress}%` }} />
                  </div>
                )}
                {isDownloaded && (
                  <p className="mt-2 text-xs text-emerald-700">
                    {t('offlineDownloadedAt', {
                      time: new Date(downloaded[pkg.id].downloadedAt).toLocaleString(lang),
                    })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {!loading && packages.length === 0 && (
          <div className="surface-card px-6 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              <PackageOpen className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{t('offlineEmptyTitle')}</h2>
            <p className="mt-1 text-sm text-slate-500">{t('offlineEmptyDesc')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
