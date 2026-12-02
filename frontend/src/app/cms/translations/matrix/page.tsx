'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Languages, Download, Upload, CheckCircle2, AlertCircle, FileText, Volume2 } from 'lucide-react';
import TranslationCellDialog, { type CoverageStatus } from '@/components/cms/TranslationCellDialog';
import { exportTranslationsCsv, exportTranslationsXlsx, importTranslationsCsv, importTranslationsXlsx, downloadTemplate } from '@/services/cmsTranslations';
import {
  getCoverageMatrix,
  getPoiTranslations,
  type CoverageCell,
  type CoverageRow,
  type Translation,
} from '@/services/cmsPois';

interface SelectedCell {
  row: CoverageRow;
  cell: CoverageCell | undefined;
  status: CoverageStatus;
}

export default function CmsTranslationMatrixPage() {
  const [rows, setRows] = useState<CoverageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SelectedCell | null>(null);
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: { line: number; message: string }[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [revision, setRevision] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const translationsCache = useRef(new Map<number, Translation[]>());
  const detailRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getCoverageMatrix(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRows([]);
          setError('Không tải được ma trận độ phủ. Kiểm tra phiên CMS hoặc kết nối backend.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => () => detailRequest.current?.abort(), []);

  const closeDialog = useCallback(() => {
    detailRequest.current?.abort();
    detailRequest.current = null;
    setSelected(null);
    setTranslation(null);
    setDetailLoading(false);
    setDetailError('');
  }, []);

  function openCell(row: CoverageRow, cell: CoverageCell | undefined, status: CoverageStatus) {
    detailRequest.current?.abort();
    detailRequest.current = null;
    setSelected({ row, cell, status });
    setTranslation(null);
    setDetailError('');

    if (!cell) {
      setDetailLoading(false);
      return;
    }

    const cached = translationsCache.current.get(row.poiId);
    if (cached) {
      setTranslation(cached.find((item) => item.languageCode === cell.languageCode) ?? null);
      setDetailLoading(false);
      return;
    }

    const controller = new AbortController();
    detailRequest.current = controller;
    setDetailLoading(true);
    getPoiTranslations(row.poiId, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        translationsCache.current.set(row.poiId, items);
        setTranslation(items.find((item) => item.languageCode === cell.languageCode) ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDetailError('Không tải được nội dung bản dịch. Kiểm tra phiên CMS hoặc kết nối backend.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
  }

  const languages = rows[0]?.languages.map((cell) => cell.languageCode) ?? [];
  const completeCount = rows.filter((row) =>
    row.languages.every((cell) => cell.hasTranslation && cell.hasTtsScript),
  ).length;

  const getCellStatus = (cell: CoverageCell | undefined): { type: CoverageStatus; label: string; color: string } => {
    if (cell?.hasAudio) {
      return { type: 'AUDIO', label: 'Audio thu sẵn', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (cell?.hasTtsScript) {
      return { type: 'TTS', label: 'Script TTS', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    if (cell?.hasTranslation) {
      return { type: 'TEXT', label: 'Có bản dịch', color: 'bg-sky-50 text-sky-700 border-sky-200' };
    }
    return { type: 'MISSING', label: 'Thiếu nội dung', color: 'bg-red-50 text-red-600 border-red-200' };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Languages className="w-5 h-5 text-emerald-600" />
            Ma trận độ phủ Ngôn ngữ & Bản dịch 
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng quan tình trạng biên dịch và audio của {rows.length} điểm POI trên {languages.length} ngôn ngữ đang kích hoạt.
            Nhấn vào từng ô để nghe audio hoặc xem nội dung chi tiết.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void exportTranslationsCsv()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Xuất CSV
          </button>
          <button
            onClick={() => void exportTranslationsXlsx()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Xuất Excel
          </button>
          <button
            onClick={() => downloadTemplate()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Tải mẫu
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {importing ? 'Đang import…' : 'Nhập CSV/Excel'}
          </button>
          <input ref={fileInputRef} type="file" accept=".csv,.xlsx" className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setImporting(true);
              setImportError('');
              try {
                const result = file.name.toLowerCase().endsWith('.xlsx')
                  ? await importTranslationsXlsx(file)
                  : await importTranslationsCsv(file);
                setImportResult(result);
                translationsCache.current.clear();
                setRevision((value) => value + 1);
              } catch (err) {
                setImportError(err instanceof Error ? err.message : 'Import thất bại');
              } finally {
                setImporting(false);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }
            }} />
        </div>
      </div>

      {importError && <p role="alert" className="text-sm text-red-700">{importError}</p>}

      {importResult && (
        <div className="rounded-xl border bg-white p-3 text-xs">
          <p>Đã import: {importResult.imported} dòng, bỏ qua {importResult.skipped} dòng.</p>
          {importResult.errors.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-red-700">
              {importResult.errors.slice(0, 20).map((e, i) => <li key={i}>Dòng {e.line}: {e.message}</li>)}
            </ul>
          )}
        </div>
      )}

      {/* Legend status indicators */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-3.5 rounded-2xl border border-slate-200/80 text-xs">
        <span className="font-bold text-slate-700">Chú thích trạng thái:</span>
        <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
          <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Audio thu sẵn của HDV
        </span>
        <span className="flex items-center gap-1.5 text-amber-700 font-medium">
          <span className="w-3 h-3 rounded-full bg-amber-400"></span> Kịch bản đọc TTS
        </span>
        <span className="flex items-center gap-1.5 text-sky-700 font-medium">
          <span className="w-3 h-3 rounded-full bg-sky-400"></span> Có bản dịch
        </span>
        <span className="flex items-center gap-1.5 text-red-600 font-medium">
          <span className="w-3 h-3 rounded-full bg-red-400"></span> Thiếu nội dung
        </span>
        {!loading && !error && (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {completeCount}/{rows.length} POI đủ bản dịch & TTS
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* The Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4 min-w-[220px]">Điểm POI</th>
              <th className="py-3 px-3 text-center">Tiến độ</th>
              {languages.map((code) => (
                <th key={code} className="py-3 px-3 text-center font-mono uppercase">
                  {code}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={Math.max(2, languages.length + 2)} className="py-10 text-center text-slate-500">
                  Đang tải ma trận độ phủ...
                </td>
              </tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr>
                <td colSpan={2} className="py-10 text-center text-slate-500">
                  Chưa có điểm POI nào để hiển thị.
                </td>
              </tr>
            )}
            {!loading && rows.map((row) => {
              const cells = new Map(row.languages.map((cell) => [cell.languageCode, cell]));
              return (
                <tr key={row.poiId} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">{row.poiName}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{row.poiCode}</span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-bold text-emerald-600">
                    {row.translationCount}/{row.languages.length}
                  </td>
                  {languages.map((code) => {
                    const status = getCellStatus(cells.get(code));
                    return (
                      <td key={code} className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => openCell(row, cells.get(code), status.type)}
                          title="Nhấn để xem chi tiết"
                          aria-label={`${row.poiName} - ${code} - ${status.label}. Nhấn để xem chi tiết`}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition hover:-translate-y-0.5 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/60 ${status.color}`}
                        >
                          {status.type === 'AUDIO' && <Volume2 className="w-3 h-3" />}
                          {status.type === 'TTS' && <FileText className="w-3 h-3" />}
                          {status.label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <TranslationCellDialog
          row={selected.row}
          cell={selected.cell}
          status={selected.status}
          translation={translation}
          loading={detailLoading}
          error={detailError}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
