'use client';

import { useEffect, useReducer, useState } from 'react';
import { listCmsPlaybackLogs, type PlaybackLogEntry } from '@/services/cmsPlayback';
import { ApiError } from '@/services/api';
import { listCmsLanguages } from '@/services/cmsLanguages';
import { listCmsPois, type CmsPoi } from '@/services/cmsPois';

export default function CmsPlaybackLogsPage() {
  const [revision, refresh] = useReducer((value: number) => value + 1, 0);
  const [total, setTotal] = useState(0);
  const [languageCodes, setLanguageCodes] = useState<string[]>([]);
  const [logs, setLogs] = useState<PlaybackLogEntry[]>([]);
  const [pois, setPois] = useState<CmsPoi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [poiId, setPoiId] = useState<string>('');
  const [triggerType, setTriggerType] = useState<string>('');
  const [languageCode, setLanguageCode] = useState<string>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listCmsLanguages(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setLanguageCodes(data.map((l) => l.code)); })
      .catch(() => { /* The logs also supply language codes for read-only accounts. */ });
    listCmsPois(new URLSearchParams({ page: '0', size: '200' }), controller.signal)
      .then((d) => { if (!controller.signal.aborted) setPois(d.content); })
      .catch(() => { /* ignore */ });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('seminar.playback') : null;
    if (channel) channel.onmessage = () => refresh();
    const refreshVisible = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', refreshVisible);
    const timer = window.setInterval(refreshVisible, 5000);
    return () => {
      channel?.close();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listCmsPlaybackLogs({
      poiId: poiId ? Number(poiId) : undefined,
      triggerType: triggerType || undefined,
      languageCode: languageCode || undefined,
      page,
      size: 20,
    }, controller.signal)
      .then((d) => {
        if (controller.signal.aborted) return;
        setLogs(d.content);
        setTotalPages(d.totalPages);
        setTotal(d.totalElements);
        if (page > 0 && page >= d.totalPages) setPage(Math.max(0, d.totalPages - 1));
        setError('');
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        setError(failure instanceof ApiError && [401, 403].includes(failure.status)
          ? 'Phiên quản trị đã hết hạn hoặc không đủ quyền. Vui lòng đăng nhập lại CMS.'
          : 'Không tải được nhật ký phát. Kiểm tra kết nối rồi nhấn Làm mới.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [poiId, triggerType, languageCode, page, revision]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900">Nhật ký phát (Playback Log)</h1>
        <button onClick={() => refresh()} disabled={loading}
          className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-emerald-700 disabled:opacity-60">
          {loading ? 'Đang tải…' : 'Làm mới'}
        </button>
      </div>
      <p className="text-sm text-slate-600">
        <strong>{total} lượt nghe</strong> · Lượt mới xuất hiện sau 2 giây phát. Số giây nghe tự cập nhật trên cùng một dòng.
      </p>
      <div className="flex flex-wrap gap-2">
        <select value={poiId} onChange={(e) => { setPoiId(e.target.value); setPage(0); }} className="rounded border px-2 py-1 text-sm">
          <option value="">Tất cả POI</option>
          {pois.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={triggerType} onChange={(e) => { setTriggerType(e.target.value); setPage(0); }} className="rounded border px-2 py-1 text-sm">
          <option value="">Tất cả trigger</option>
          <option value="GPS">GPS</option>
          <option value="QR">QR</option>
          <option value="MANUAL">MANUAL</option>
        </select>
        <select value={languageCode} onChange={(e) => { setLanguageCode(e.target.value); setPage(0); }} className="rounded border px-2 py-1 text-sm">
          <option value="">Tất cả ngôn ngữ</option>
          {Array.from(new Set([...languageCodes, ...logs.map((log) => log.languageCode), languageCode]))
            .filter(Boolean).map((code) => <option key={code} value={code}>{code}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!loading && !error && !logs.length && <p>Chưa có lượt nghe phù hợp.</p>}
      <div className="overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-2">Thời gian</th>
              <th className="p-2">POI</th>
              <th className="p-2">Trigger</th>
              <th className="p-2">Mode</th>
              <th className="p-2">Ngôn ngữ</th>
              <th className="p-2">Giây nghe</th>
              <th className="p-2">Hợp lệ</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b">
                <td className="p-2">{new Date(/(Z|[+-]\d{2}:\d{2})$/.test(l.startTime) ? l.startTime : l.startTime + 'Z').toLocaleString('vi-VN')}</td>
                <td className="p-2">{l.poiName ?? pois.find((poi) => poi.id === l.poiId)?.name ?? l.poiId ?? '—'}</td>
                <td className="p-2">{l.triggerType}</td>
                <td className="p-2">{l.audioMode}</td>
                <td className="p-2">{l.languageCode}</td>
                <td className="p-2">{l.listenedSeconds}</td>
                <td className="p-2">{l.validListen ? '✓' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2 items-center text-sm">
        <button disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="rounded border px-2 py-1">Trước</button>
        <span>Trang {page + 1}/{Math.max(1, totalPages)}</span>
        <button disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded border px-2 py-1">Sau</button>
      </div>
    </div>
  );
}