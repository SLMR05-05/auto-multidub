'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { QrCode } from 'lucide-react';
import { ApiError } from '@/services/api';
import { resolveVisitorQr } from '@/services/visitorCatalog';
import { useLanguageStore } from '@/stores/languageStore';
import { usePlayerStore } from '@/stores/playerStore';

export default function VisitorQrForm({ initialCode = '', embedded = false }: { initialCode?: string; embedded?: boolean }) {
  const router = useRouter();
  const [input, setInput] = useState(initialCode);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const pendingRef = useRef(false);
  const resolvedRef = useRef('');
  const language = useLanguageStore((state) => state.currentLang);
  const playPoi = usePlayerStore((state) => state.playPoi);

  const resolve = useCallback(async (raw: string) => {
    const value = raw.trim();
    const code = value.match(/\/q\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/)?.[1] ?? value;
    if (!/^[A-Za-z0-9]{1,120}$/.test(code)) {
      setError('Hãy nhập mã hoặc liên kết QR hợp lệ.');
      return;
    }
    if (pendingRef.current || resolvedRef.current === code) return;
    pendingRef.current = true;
    setPending(true);
    setError('');
    try {
      const poi = await resolveVisitorQr(code, language);
      resolvedRef.current = code;
      playPoi(poi, true, 'QR', code);
      router.push(`/poi/${poi.id}`);
    } catch (failure) {
      setError(failure instanceof ApiError && [404, 410].includes(failure.status)
        ? 'Mã QR không tồn tại hoặc đã ngừng hoạt động.'
        : 'Không mở được mã QR. Vui lòng thử lại.');
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, [language, playPoi, router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void resolve(input);
  }

  // Deep link /q/{code} (and a scanned code) opens the POI without an extra tap.
  useEffect(() => {
    if (initialCode) void resolve(initialCode);
  }, [initialCode, resolve]);

  const section = (
    <section className={`${embedded ? '' : 'mx-auto max-w-lg'} space-y-4 rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl`}>
      {!embedded && (
        <h1 className="flex items-center gap-2 text-xl font-bold"><QrCode aria-hidden="true" /> Mở điểm thuyết minh bằng mã QR</h1>
      )}
      <p className="text-sm text-slate-300">Nhập mã trên bảng hướng dẫn hoặc dán liên kết đã quét bằng camera điện thoại.</p>
      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <label htmlFor="qr-code" className="sr-only">Mã hoặc liên kết QR</label>
        <input id="qr-code" name="qr-code" required value={input} onChange={(event) => setInput(event.target.value)}
          autoComplete="off" spellCheck={false} placeholder="Ví dụ: 7RcGtTOoW5"
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" />
        <button type="submit" disabled={pending} className="rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold transition-colors hover:bg-emerald-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
          {pending ? 'Đang tra mã…' : 'Mở'}
        </button>
      </form>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </section>
  );

  if (embedded) return section;
  return (
    <div className="min-h-screen bg-slate-950 px-4 pb-28 pt-10 text-white">
      {section}
    </div>
  );
}
