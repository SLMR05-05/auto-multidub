'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError, apiUrl } from '@/services/api';
import { clearCmsSession, publishCatalog, readCmsSession, type PublishResult } from '@/services/cms';
import { listAllCmsPois, poiStatusLabels, type CmsPoi } from '@/services/cmsPois';
import {
  listCmsPackages, createCmsPackage, deleteCmsPackage, pruneCmsPackages,
  retryCmsPackage, type OfflinePackage,
} from '@/services/cmsPackages';
import { listPublicLanguages } from '@/services/cmsLanguages';
import { listCmsTours } from '@/services/cmsTours';
import { listCmsWards } from '@/services/cmsGeography';
import type { Language, Tour, Ward } from '@/types';

export default function CmsPublishPage() {
  const router = useRouter();
  const [pois, setPois] = useState<CmsPoi[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [packages, setPackages] = useState<OfflinePackage[]>([]);
  const [result, setResult] = useState<PublishResult | null>(null);
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [packageError, setPackageError] = useState('');
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState('UNPUBLISHED');
  const [retrying, setRetrying] = useState<number | null>(null);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [tours, setTours] = useState<Tour[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [scope, setScope] = useState<'ALL' | 'TOUR' | 'WARD'>('ALL');
  const [builder, setBuilder] = useState({ name: '', languageCode: 'vi', tourId: '', wardId: '' });
  const [creating, setCreating] = useState(false);
  const [builderNotice, setBuilderNotice] = useState('');
  const [deletingPackage, setDeletingPackage] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listPublicLanguages(controller.signal),
      listCmsTours({ status: 'PUBLISHED', page: 0, size: 200 }, controller.signal),
      listCmsWards(controller.signal),
    ]).then(([languageItems, tourPage, wardItems]) => {
      if (controller.signal.aborted) return;
      setLanguages(languageItems);
      setTours(tourPage.content);
      setWards(wardItems);
      setBuilder((current) => ({
        ...current,
        languageCode: languageItems.some((item) => item.code === current.languageCode)
          ? current.languageCode : (languageItems[0]?.code ?? 'vi'),
      }));
    }).catch(() => { /* builder sections stay empty; publishing still works */ });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listAllCmsPois(controller.signal).then((items) => {
      if (controller.signal.aborted) return;
      setPois(items.filter((poi) => poi.status !== 'ARCHIVED'));
      setSelected(new Set(items.filter((poi) => poi.status === 'READY').map((poi) => poi.id)));
      setError('');
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Không tải được POI.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      try {
        const items = await listCmsPackages(controller.signal);
        if (!controller.signal.aborted) { setPackages(items); setPackageError(''); }
      } catch (failure) {
        if (!controller.signal.aborted) setPackageError(failure instanceof Error ? failure.message : 'Không tải được gói offline.');
      } finally { inFlight = false; }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [revision]);

  async function handlePublish() {
    if (pending || !selected.size) return;
    const session = readCmsSession();
    if (!session) { router.replace('/cms/login'); return; }
    setPending(true); setError(''); setResult(null);
    try {
      const response = await publishCatalog(session.token, [...selected]);
      setResult(response);
      if (!response.issues.length) {
        setSelected(new Set());
        setRevision((value) => value + 1);
      }
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) {
        clearCmsSession(); router.replace('/cms/login');
      } else {
        setError(failure instanceof Error ? failure.message : 'Không thể xuất bản dữ liệu.');
      }
    } finally { setPending(false); }
  }

  async function handleCreatePackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    if (scope === 'TOUR' && !builder.tourId) { setPackageError('Chọn tour cần đóng gói.'); return; }
    if (scope === 'WARD' && !builder.wardId) { setPackageError('Chọn phường cần đóng gói.'); return; }
    setCreating(true); setPackageError(''); setBuilderNotice('');
    try {
      await createCmsPackage({
        name: builder.name.trim() || `Dữ liệu tham quan · ${builder.languageCode}`,
        languageCode: builder.languageCode,
        ...(scope === 'TOUR' ? { tourId: Number(builder.tourId) } : {}),
        ...(scope === 'WARD' ? { wardId: Number(builder.wardId) } : {}),
      });
      setBuilderNotice('Đã tạo gói offline. Danh sách bên dưới sẽ tự cập nhật.');
      setBuilder((current) => ({ ...current, name: '' }));
      setRevision((value) => value + 1);
    } catch (failure) {
      setPackageError(failure instanceof Error ? failure.message : 'Không tạo được gói offline.');
    } finally {
      setCreating(false);
    }
  }

  async function handleDeletePackage(pkg: OfflinePackage) {
    if (!window.confirm(`Xóa gói ${pkg.code} (${pkg.languageCode})?`)) return;
    setDeletingPackage(pkg.id); setPackageError('');
    try {
      await deleteCmsPackage(pkg.id);
      setPackages((current) => current.filter((item) => item.id !== pkg.id));
    } catch (failure) {
      setPackageError(failure instanceof Error ? failure.message : 'Không xóa được gói.');
    } finally {
      setDeletingPackage(null);
    }
  }

  async function handlePrunePackages() {
    if (!window.confirm('Dọn các gói READY cũ, giữ bản mới nhất cho mỗi ngôn ngữ và phạm vi?')) return;
    setPackageError('');
    try {
      const result = await pruneCmsPackages();
      setRevision((value) => value + 1);
      setBuilderNotice(result.message);
    } catch (failure) {
      setPackageError(failure instanceof Error ? failure.message : 'Không dọn được gói cũ.');
    }
  }

  const visible = pois.filter((poi) => filter === 'ALL' || (filter === 'UNPUBLISHED'
    ? poi.status === 'DRAFT' || poi.status === 'READY' : poi.status === filter));

  const displayPackages = Array.from(packages.reduce((latest, pkg) => {
    const key = `${pkg.languageCode}:${pkg.tourId ?? 'all'}:${pkg.wardId ?? 'all'}`;
    const current = latest.get(key);
    if (!current || (current.status !== 'READY' && pkg.status === 'READY')) {
      latest.set(key, pkg);
    }
    return latest;
  }, new Map<string, OfflinePackage>()).values());

  return <div className="max-w-6xl space-y-6">
    <section className="space-y-4 rounded-2xl border bg-white p-6">
      <h1 className="text-xl font-bold">Xuất bản dữ liệu tham quan</h1>
      <p className="text-sm text-slate-600">Chọn POI cần xuất bản. Hệ thống kiểm tra toàn bộ lựa chọn trước khi phát hành một phiên bản dữ liệu và tạo gói offline cho các ngôn ngữ.</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm">Trạng thái
          <select aria-label="Trạng thái xuất bản" value={filter} onChange={(e) => setFilter(e.target.value)} className="ml-2 rounded border p-2">
            <option value="UNPUBLISHED">Chưa xuất bản</option>
            <option value="READY">Sẵn sàng duyệt</option>
            <option value="DRAFT">Bản nháp</option>
            <option value="PUBLISHED">Đã xuất bản</option>
            <option value="ALL">Tất cả</option>
          </select>
        </label>
        <button type="button" disabled={pending || loading} onClick={() => setRevision((value) => value + 1)}
          className="rounded border px-3 py-2 text-sm">Tải lại</button>
        <Link href="/cms/poi/editor" className="text-sm text-emerald-700 underline">Tạo POI mới</Link>
      </div>
      {loading ? <p role="status">Đang tải POI…</p> : <div className="max-h-96 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b">
            <th className="p-2"><input type="checkbox" aria-label="Chọn tất cả POI đang hiển thị"
              disabled={pending || !visible.length} checked={Boolean(visible.length) && visible.every((poi) => selected.has(poi.id))}
              onChange={(e) => setSelected((current) => {
                const next = new Set(current);
                visible.forEach((poi) => { if (e.target.checked) next.add(poi.id); else next.delete(poi.id); });
                return next;
              })} /></th><th>POI</th><th>Trạng thái</th><th>Phiên bản</th>
          </tr></thead>
          <tbody>{visible.map((poi) => <tr key={poi.id} className="border-b">
            <td className="p-2"><input type="checkbox" aria-label={`Chọn ${poi.name}`} disabled={pending} checked={selected.has(poi.id)}
              onChange={(e) => setSelected((current) => {
                const next = new Set(current);
                if (e.target.checked) next.add(poi.id); else next.delete(poi.id);
                return next;
              })} /></td>
            <td className="py-3"><Link href={`/cms/poi/editor/${poi.id}`} className="text-emerald-700 underline">{poi.name}</Link><p className="text-xs text-slate-500">{poi.code}</p></td>
            <td>{poiStatusLabels[poi.status]}</td><td>{poi.version}</td>
          </tr>)}</tbody>
        </table>
        {!visible.length && <p className="py-3 text-sm text-slate-500">Không có POI ở trạng thái này.</p>}
      </div>}
      <button type="button" disabled={pending || loading || !selected.size} onClick={() => void handlePublish()}
        className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
        {pending ? 'Đang xuất bản…' : `Xuất bản ${selected.size} POI đã chọn`}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {result && <div role={result.issues.length ? 'alert' : 'status'} className="space-y-2 text-sm">
        <p>Phiên bản dữ liệu {result.dataVersion}. Số POI được xuất bản: {result.publishedCount}.</p>
        {result.issues.length ? <ul className="list-disc pl-5 text-red-800">
          {result.issues.map((issue, index) => <li key={`${issue.poiId}-${index}`}>
            <Link href={`/cms/poi/editor/${issue.poiId}`} className="underline">{issue.poiCode}</Link>: {issue.message}
          </li>)}
        </ul> : <p className="text-emerald-800">Đã xuất bản. Các tác vụ tạo gói offline được hiển thị bên dưới.</p>}
      </div>}
    </section>

    <section className="space-y-4 rounded-2xl border bg-white p-6">
      <div>
        <h2 className="text-lg font-bold">Tạo gói offline theo phạm vi</h2>
        <p className="text-sm text-slate-500">
          Chọn ngôn ngữ và phạm vi dữ liệu đã xuất bản. Gói được tạo ngay và có thể tải ở bảng bên dưới.
        </p>
      </div>
      <form onSubmit={(event) => void handleCreatePackage(event)} className="grid gap-3 md:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">
          Tên gói
          <input
            value={builder.name}
            onChange={(event) => setBuilder((current) => ({ ...current, name: event.target.value }))}
            placeholder={`Dữ liệu tham quan · ${builder.languageCode}`}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Ngôn ngữ
          <select
            value={builder.languageCode}
            onChange={(event) => setBuilder((current) => ({ ...current, languageCode: event.target.value }))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {languages.map((language) => (
              <option key={language.code} value={language.code}>{language.nativeName} ({language.code})</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Phạm vi
          <select
            value={scope}
            onChange={(event) => setScope(event.target.value as 'ALL' | 'TOUR' | 'WARD')}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">Toàn bộ POI đã xuất bản</option>
            <option value="TOUR">Theo tuyến tour</option>
            <option value="WARD">Theo phường</option>
          </select>
        </label>
        {scope === 'TOUR' && (
          <label className="text-xs font-semibold text-slate-600">
            Tour đã xuất bản
            <select
              value={builder.tourId}
              onChange={(event) => setBuilder((current) => ({ ...current, tourId: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Chọn tour…</option>
              {tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.name}</option>)}
            </select>
          </label>
        )}
        {scope === 'WARD' && (
          <label className="text-xs font-semibold text-slate-600">
            Phường
            <select
              value={builder.wardId}
              onChange={(event) => setBuilder((current) => ({ ...current, wardId: event.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Chọn phường…</option>
              {wards.map((ward) => <option key={ward.id} value={ward.id}>{ward.name}</option>)}
            </select>
          </label>
        )}
        <div className="flex items-end">
          <button
            type="submit"
            disabled={creating || !languages.length}
            className="w-full rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
          >
            {creating ? 'Đang tạo gói…' : 'Tạo gói offline'}
          </button>
        </div>
      </form>
      {builderNotice && <p role="status" className="text-sm text-emerald-700">{builderNotice}</p>}
      {packageError && <p role="alert" className="text-sm text-red-700">{packageError}</p>}
    </section>

    <section className="space-y-4 rounded-2xl border bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Gói offline</h2>
          <p className="text-sm text-slate-500">Tự cập nhật mỗi 5 giây. Giữ bản mới nhất cho mỗi ngôn ngữ và phạm vi.</p>
        </div>
        <button
          type="button"
          onClick={() => void handlePrunePackages()}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          Dọn gói cũ
        </button>
      </div>
      {!displayPackages.length && <p className="text-sm">Chưa có gói offline.</p>}
      <div className="max-h-[520px] overflow-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b"><th className="p-2">Ngôn ngữ / gói</th><th>Phạm vi</th><th>Version</th><th>Trạng thái</th><th>SHA-256</th><th>Thao tác</th></tr></thead>
          <tbody>{displayPackages.map((pkg) => <tr key={pkg.id} className="border-b">
            <td className="p-2">
              <strong>{pkg.languageCode}</strong>
              <p className="text-xs text-slate-500">{pkg.name}</p>
              <p className="text-[11px] text-slate-500">{pkg.code} · {pkg.poiCount} POI</p>
            </td>
            <td className="text-xs text-slate-600">
              {pkg.tourId ? `Tour #${pkg.tourId}` : pkg.wardId ? `Phường #${pkg.wardId}` : 'Toàn bộ'}
            </td>
            <td>{pkg.dataVersion}</td>
            <td>{pkg.status === 'READY' ? 'Sẵn sàng' : pkg.status === 'BUILDING' ? 'Đang tạo' : 'Thất bại'}
              {pkg.errorMessage && <p className="max-w-xs text-xs text-red-700">{pkg.errorMessage}</p>}
            </td>
            <td><code title={pkg.checksumSha256 ?? ''}>{pkg.checksumSha256?.slice(0, 12) ?? '—'}</code></td>
            <td className="space-x-2 py-2 whitespace-nowrap">
              {pkg.downloadUrl && <a href={apiUrl(pkg.downloadUrl)} className="text-emerald-700 underline">Tải ZIP ({pkg.sizeBytes < 1048576 ? `${Math.max(1, Math.round(pkg.sizeBytes / 1024))} KB` : `${(pkg.sizeBytes / 1048576).toFixed(1)} MB`})</a>}
              {pkg.status === 'FAILED' && <button type="button" disabled={retrying !== null} className="rounded border px-2 py-1"
                onClick={async () => {
                  setRetrying(pkg.id);
                  try { await retryCmsPackage(pkg.id); setRevision((value) => value + 1); }
                  catch (failure) { setPackageError(failure instanceof Error ? failure.message : 'Không thử lại được.'); }
                  finally { setRetrying(null); }
                }}>{retrying === pkg.id ? 'Đang gửi…' : 'Thử tạo lại'}</button>}
              <button
                type="button"
                disabled={deletingPackage !== null}
                onClick={() => void handleDeletePackage(pkg)}
                className="rounded border border-rose-200 px-2 py-1 text-rose-600 transition-colors hover:bg-rose-50"
              >
                {deletingPackage === pkg.id ? 'Đang xóa…' : 'Xóa'}
              </button>
            </td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  </div>;
}
