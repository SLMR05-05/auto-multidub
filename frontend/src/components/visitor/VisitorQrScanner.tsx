'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useEffect, useRef, useState } from 'react';
import { CameraOff, QrCode } from 'lucide-react';

interface Props {
  onDetected: (code: string) => void;
}

export default function VisitorQrScanner({ onDetected }: Props) {
  const t = useVisitorTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hasBarcodeDetector = 'BarcodeDetector' in window;
    setSupported(hasBarcodeDetector);
    if (!hasBarcodeDetector) return;

    let stream: MediaStream | null = null;
    let raf = 0;
    let active = true;
    const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!active || !videoRef.current) return;
        videoRef.current.muted = true;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setScanning(true);

        const loop = async () => {
          if (!active || !videoRef.current) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes && barcodes.length > 0) {
              const value = barcodes[0].rawValue as string;
              const code = value.match(/\/q\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/)?.[1] ?? value;
              if (/^[A-Za-z0-9]{1,120}$/.test(code)) {
                onDetected(code);
                active = false;
                return;
              }
            }
          } catch {
            // ignore detection errors
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        setError(e instanceof Error ? e.message : t("Không mở được camera."));
        setScanning(false);
      }
    }

    void start();

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [onDetected]);

  if (supported === false) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-600">
        <CameraOff className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        {t("Trình duyệt không hỗ trợ quét QR tự động. Vui lòng nhập mã thủ công bên dưới.")}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1f1a]">
        <video ref={videoRef} className="h-full w-full object-cover" playsInline aria-label={t("Khung hình camera quét mã QR")} />
        {scanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <div className="h-44 w-44 rounded-2xl border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(13,31,26,0.35)]" />
          </div>
        )}
        {!scanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/60">
            <QrCode className="h-9 w-9" aria-hidden="true" />
            <p className="text-xs font-medium" role="status">{error ? t("Camera không khả dụng") : t("Đang mở camera…")}</p>
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </div>
  );
}
