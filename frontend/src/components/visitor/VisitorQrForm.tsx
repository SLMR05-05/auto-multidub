'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, QrCode } from 'lucide-react';
import { ApiError } from '@/services/api';
import { resolveVisitorQr } from '@/services/visitorCatalog';
import { useLanguageStore } from '@/stores/languageStore';
import { usePlayerStore } from '@/stores/playerStore';

export default function VisitorQrForm({ initialCode = '', embedded = false }: { initialCode?: string; embedded?: boolean }) {
  const t = useVisitorTranslation();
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
      setError(t("Hãy nhập mã hoặc liên kết QR hợp lệ."));
      return;
    }
    if (pendingRef.current || resolvedRef.current === code) return;
    pendingRef.current = true;
    setPending(true);
    setError('');
    try {
      let requested = language;
      let poi = await resolveVisitorQr(code, requested);
      while (requested !== useLanguageStore.getState().currentLang) {
        requested = useLanguageStore.getState().currentLang;
        poi = await resolveVisitorQr(code, requested);
      }
      resolvedRef.current = code;
      playPoi(poi, true, 'QR', code);
      router.push(`/poi/${poi.id}`);
    } catch (failure) {
      setError(failure instanceof ApiError && [404, 410].includes(failure.status)
        ? t("Mã QR không tồn tại hoặc đã ngừng hoạt động.")
        : t("Không mở được mã QR. Vui lòng thử lại."));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }, [language, playPoi, router, t]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void resolve(input);
  }

  // Deep link /q/{code} (and a scanned code) opens the POI without an extra tap.
  useEffect(() => {
    if (initialCode) void resolve(initialCode);
  }, [initialCode, resolve]);

  const section = (
    <section className={`${embedded ? '' : 'mx-auto w-full max-w-lg'} rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft`}>
      {!embedded && (
        <>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">
            {pending ? t("Đang mở điểm thuyết minh…") : t("Mở điểm bằng mã QR")}
          </h1>
        </>
      )}
      <p className={`text-sm leading-relaxed text-slate-600 ${embedded ? '' : 'mt-1'}`}>
        {pending
          ? t("Hệ thống đang tra mã và chuẩn bị audio theo ngôn ngữ bạn chọn.")
          : t("Nhập mã trên bảng hướng dẫn hoặc dán liên kết đã quét bằng camera điện thoại.")}
      </p>

      {pending ? (
        <p className="mt-5 flex items-center gap-2 text-sm font-medium text-emerald-800" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t("Đang tra mã…")}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="qr-code" className="sr-only">{t("Mã hoặc liên kết QR")}</label>
          <input
            id="qr-code"
            name="qr-code"
            required
            value={input}
            onChange={(event) => setInput(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder={t("Ví dụ: 7RcGtTOoW5")}
            className="field min-w-0 flex-1"
          />
          <button type="submit" disabled={pending} className="btn-primary shrink-0">
            {t("Mở điểm")}
          </button>
        </form>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
          <p role="alert" className="text-sm text-rose-700">{error}</p>
          <Link href="/qr" className="mt-1 inline-block text-xs font-semibold text-rose-700 underline underline-offset-2">
            {t("Thử quét lại hoặc nhập mã khác")}
          </Link>
        </div>
      )}
    </section>
  );

  if (embedded) return section;
  return (
    <div className="flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4 pb-24 pt-8">
      <div className="w-full max-w-lg">
        <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-emerald-800">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {t("Về bản đồ")}
        </Link>
        {section}
      </div>
    </div>
  );
}
