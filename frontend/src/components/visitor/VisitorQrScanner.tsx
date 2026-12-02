'use client';

import { useEffect, useRef, useState } from 'react';
import { QrCode } from 'lucide-react';

interface Props {
  onDetected: (code: string) => void;
}

export default function VisitorQrScanner({ onDetected }: Props) {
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
        setError(e instanceof Error ? e.message : 'Không mở được camera.');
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
      <div className="rounded-2xl bg-slate-800 p-4 text-sm text-slate-300">
        <QrCode aria-hidden="true" className="inline w-4 h-4 mr-1" />
        Trình duyệt không hỗ trợ quét QR tự động. Vui lòng nhập mã thủ công bên dưới.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-2xl bg-black">
        <video ref={videoRef} className="w-full" playsInline aria-label="Khung hình camera quét mã QR" />
        {scanning && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="h-48 w-48 border-2 border-emerald-400 rounded-lg" />
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {!scanning && !error && <p role="status" className="text-sm text-slate-300">Đang mở camera…</p>}
    </div>
  );
}