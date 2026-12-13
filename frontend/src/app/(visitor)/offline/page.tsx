'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect } from 'react';
import { useOfflineStore } from '@/stores/offlineStore';

export default function OfflineCenterPage() {
  const t = useVisitorTranslation();
  const { packages, downloaded, downloading, loading, load, download, remove } = useOfflineStore();

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">{t("Trung tâm tải Offline")}</h1>
        {loading && <p>{t("Đang tải danh sách gói…")}</p>}
        <ul className="space-y-3">
          {packages.map((pkg) => {
            const isDownloaded = Boolean(downloaded[pkg.id]);
            const progress = downloading[pkg.id];
            return (
              <li key={pkg.id} className="rounded-2xl border bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{pkg.name.split(' · ').map(t.known).join(' · ')}</p>
                    <p className="text-xs text-slate-500">{pkg.languageCode} · {pkg.poiCount} POI · {(pkg.sizeBytes / 1048576).toFixed(1)} MB · v{pkg.dataVersion}</p>
                    {pkg.checksumSha256 && <p className="text-[10px] font-mono text-slate-400">SHA-256: {pkg.checksumSha256.slice(0, 12)}…</p>}
                  </div>
                  <div className="flex gap-2">
                    {isDownloaded ? (
                      <button onClick={() => void remove(pkg.id)} className="rounded-xl border px-3 py-2 text-xs font-semibold text-rose-600">{t("Xóa")}</button>
                    ) : (
                      <button onClick={() => void download(pkg)} disabled={progress !== undefined}
                        className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                        {progress !== undefined ? t("Đang tải {0}%", progress) : t("Tải")}
                      </button>
                    )}
                  </div>
                </div>
                {progress !== undefined && (
                  <div className="mt-2 h-1.5 w-full rounded bg-slate-100">
                    <div className="h-1.5 rounded bg-emerald-600 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                )}
                {isDownloaded && (
                  <p className="mt-2 text-xs text-emerald-700">{t("Đã tải ·")} {new Date(downloaded[pkg.id].downloadedAt).toLocaleString(t.language)}</p>
                )}
              </li>
            );
          })}
        </ul>
        {!loading && packages.length === 0 && <p className="text-sm text-slate-500">{t("Chưa có gói offline nào.")}</p>}
      </div>
    </div>
  );
}