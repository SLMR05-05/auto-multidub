'use client';

import { useEffect, useState } from 'react';
import { listCmsPlaybackLogs, type PlaybackLogEntry } from '@/services/cmsPlayback';
import { listCmsPois, type CmsPoi } from '@/services/cmsPois';
import { listPublicLanguages } from '@/services/cmsLanguages';
import type { Language } from '@/types';

export default function CmsPlaybackLogsPage() {
  const [logs, setLogs] = useState<PlaybackLogEntry[]>([]);
  const [pois, setPois] = useState<CmsPoi[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [poiId, setPoiId] = useState<string>('');
  const [triggerType, setTriggerType] = useState<string>('');
  const [languageCode, setLanguageCode] = useState<string>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listCmsPois(new URLSearchParams({ page: '0', size: '200' }), controller.signal)
      .then((d) => { if (!controller.signal.aborted) setPois(d.content); })
      .catch(() => { /* ignore */ });
    listPublicLanguages(controller.signal)
      .then((items) => { if (!controller.signal.aborted) setLanguages(items); })
      .catch(() => { /* ignore */ });
    return () => controller.abort();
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
        setError('');
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Không tải được nhật ký phát.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [poiId, triggerType, languageCode, page]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Nhật ký phát (Playback Log)</h1>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Lọc theo POI" value={poiId} onChange={(e) => { setPoiId(e.target.value); setPage(0); }} className="max-w-56 rounded border py-1 pl-2 pr-8 text-sm">
          <option value="">Tất cả POI</option>
          {pois.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select aria-label="Lọc theo trigger" value={triggerType} onChange={(e) => { setTriggerType(e.target.value); setPage(0); }} className="rounded border py-1 pl-2 pr-8 text-sm">
          <option value="">Tất cả trigger</option>
          <option value="GPS">GPS</option>
          <option value="QR">QR</option>
          <option value="MANUAL">MANUAL</option>
        </select>
        <select aria-label="Lọc theo ngôn ngữ" value={languageCode} onChange={(e) => { setLanguageCode(e.target.value); setPage(0); }} className="rounded border py-1 pl-2 pr-8 text-sm">
          <option value="">Tất cả ngôn ngữ</option>
          {languages.map((language) => <option key={language.code} value={language.code}>{language.code}</option>)}
        </select>
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {loading && <p>Đang tải…</p>}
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
                <td className="p-2">{new Date(l.startTime).toLocaleString()}</td>
                <td className="p-2">{l.poiId ? (pois.find((p) => p.id === l.poiId)?.name ?? `#${l.poiId}`) : '—'}</td>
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