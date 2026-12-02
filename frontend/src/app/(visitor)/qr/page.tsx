'use client';

import { Camera, QrCode } from 'lucide-react';
import { useState } from 'react';
import VisitorQrForm from '@/components/visitor/VisitorQrForm';
import VisitorQrScanner from '@/components/visitor/VisitorQrScanner';

const STEPS = [
  'Mở camera và đưa mã QR trên bảng hướng dẫn vào khung hình.',
  'Hoặc nhập mã ngắn in cạnh mã QR vào ô bên cạnh.',
  'Điểm thuyết minh sẽ tự mở và phát audio theo ngôn ngữ đang chọn.',
];

export default function QrScannerPage() {
  const [scanned, setScanned] = useState('');
  return (
    <div className="min-h-screen bg-slate-950 px-4 pb-28 pt-8 text-white md:flex md:min-h-[calc(100dvh-4rem)] md:items-center md:py-10">
      <div className="mx-auto grid w-full max-w-5xl gap-8 md:grid-cols-[1fr_1.05fr] md:items-start">
        <section className="space-y-4 md:sticky md:top-24">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" /> Quét mã tại điểm tham quan
          </span>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold leading-tight md:text-4xl">
            <QrCode className="hidden h-8 w-8 shrink-0 text-emerald-400 md:block" aria-hidden="true" />
            Mở điểm thuyết minh bằng mã QR
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Mỗi bảng hướng dẫn tại điểm tham quan có một mã QR riêng. Quét mã để mở đúng điểm, đúng ngôn ngữ và bắt đầu nghe thuyết minh.
          </p>
          <ol className="space-y-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm text-slate-300">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-800 text-[11px] font-bold text-emerald-300">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <Camera className="h-4 w-4" aria-hidden="true" /> Camera chỉ dùng để đọc mã, không lưu hình ảnh.
          </p>
        </section>

        <div className="space-y-4">
          <VisitorQrScanner onDetected={(code) => setScanned(code)} />
          {scanned && <p className="text-sm text-emerald-300" role="status">Đã quét: {scanned}</p>}
          <VisitorQrForm initialCode={scanned} embedded />
        </div>
      </div>
    </div>
  );
}
