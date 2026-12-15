'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { Camera, QrCode, ScanLine } from 'lucide-react';
import { useState } from 'react';
import VisitorQrForm from '@/components/visitor/VisitorQrForm';
import VisitorQrScanner from '@/components/visitor/VisitorQrScanner';

const STEPS = [
  'Mở camera và đưa mã QR trên bảng hướng dẫn vào khung hình.',
  'Hoặc nhập mã ngắn in cạnh mã QR vào ô bên cạnh.',
  'Điểm thuyết minh sẽ tự mở và phát audio theo ngôn ngữ đang chọn.',
];

export default function QrScannerPage() {
  const t = useVisitorTranslation();
  const [scanned, setScanned] = useState('');
  return (
    <div className="min-h-screen pb-28 pt-6 md:pt-10">
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 sm:px-6 md:grid-cols-[0.9fr_1.1fr] md:items-start lg:px-8">
        <section className="rise-in space-y-4 md:sticky md:top-24">
          <p className="eyebrow">
            <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
            {t("Quét mã tại điểm tham quan")}
          </p>
          <h1 className="font-display text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 md:text-[2.6rem]">
            {t("Mở điểm thuyết minh bằng mã QR")}
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-600">
            {t("Mỗi bảng hướng dẫn tại điểm tham quan có một mã QR riêng. Quét mã để mở đúng điểm, đúng ngôn ngữ và bắt đầu nghe.")}
          </p>

          <ol className="space-y-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-700 text-[12px] font-bold text-white">
                  {index + 1}
                </span>
                <span className="pt-0.5">{t.known(step)}</span>
              </li>
            ))}
          </ol>

          <p className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-3 py-2 text-xs text-slate-500">
            <Camera className="h-4 w-4 text-slate-500" aria-hidden="true" /> {t("Camera chỉ dùng để đọc mã, không lưu hình ảnh.")}
          </p>
        </section>

        <div className="space-y-4">
          <div className="surface-card p-4 md:p-5">
            <p className="mb-3 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">
              <QrCode className="h-4 w-4 text-emerald-700" aria-hidden="true" /> {t("Quét bằng camera")}
            </p>
            <VisitorQrScanner onDetected={(code) => setScanned(code)} />
          </div>

          {scanned && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
              {t("Đã quét mã:")} <strong>{scanned}</strong>
            </p>
          )}

          <VisitorQrForm initialCode={scanned} embedded />
        </div>
      </div>
    </div>
  );
}
