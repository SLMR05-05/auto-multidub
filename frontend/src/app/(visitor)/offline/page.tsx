'use client';

import { useEffect } from 'react';
import { CheckCircle2, Download, Loader2, PackageOpen, Trash2 } from 'lucide-react';
import { useOfflineStore } from '@/stores/offlineStore';

export default function OfflineCenterPage() {
  const { packages, downloaded, downloading, loading, load, download, remove } = useOfflineStore();

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 pb-28 pt-6 md:p-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <Download className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 md:text-2xl">Trung tâm tải Offline</h1>
            <p className="mt-0.5 text-xs text-slate-500 md:text-sm">
              Tải sẵn dữ liệu thuyết minh để dùng khi mất mạng hoặc đang roaming.
            </p>
          </div>
        </header>

        {loading && (
          <p className="flex items-center gap-2 text-sm text-slate-500" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Đang tải danh sách gói…
          </p>
        )}

        <ul className="space-y-3">
          {packages.map((pkg) => {
            const isDownloaded = Boolean(downloaded[pkg.id]);
            const progress = downloading[pkg.id];
            return (
              <li key={pkg.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-bold text-slate-900">{pkg.name}</p>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                        {pkg.languageCode}
                      </span>
                      {isDownloaded && (
                        <span className="flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Đã tải
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {pkg.poiCount} POI · {(pkg.sizeBytes / 1048576).toFixed(1)} MB · v{pkg.dataVersion}
                    </p>
                    {pkg.checksumSha256 && (
                      <p className="font-mono text-[10px] text-slate-400">SHA-256: {pkg.checksumSha256.slice(0, 12)}…</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {isDownloaded ? (
                      <button
                        onClick={() => void remove(pkg.id)}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Xóa
                      </button>
                    ) : (
                      <button
                        onClick={() => void download(pkg)}
                        disabled={progress !== undefined}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {progress !== undefined ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
                        {progress !== undefined ? `Đang tải ${progress}%` : 'Tải'}
                      </button>
                    )}
                  </div>
                </div>
                {progress !== undefined && (
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`Tiến độ tải ${pkg.name}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                )}
                {isDownloaded && (
                  <p className="mt-2 text-xs text-emerald-700">
                    Đã tải · {new Date(downloaded[pkg.id].downloadedAt).toLocaleString()}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {!loading && packages.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <PackageOpen className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-slate-600">Chưa có gói offline nào.</p>
            <p className="text-xs text-slate-400">Gói sẽ xuất hiện sau khi quản trị viên xuất bản dữ liệu.</p>
          </div>
        )}
      </div>
    </div>
  );
}
