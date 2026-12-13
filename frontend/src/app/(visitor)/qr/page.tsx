'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useState } from 'react';
import VisitorQrForm from '@/components/visitor/VisitorQrForm';
import VisitorQrScanner from '@/components/visitor/VisitorQrScanner';

export default function QrScannerPage() {
  const t = useVisitorTranslation();
  const [scanned, setScanned] = useState('');
  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white space-y-6">
      <VisitorQrScanner onDetected={(code) => setScanned(code)} />
      {scanned && <p className="text-sm text-emerald-300">{t("Đã quét:")} {scanned}</p>}
      <VisitorQrForm initialCode={scanned} />
    </div>
  );
}