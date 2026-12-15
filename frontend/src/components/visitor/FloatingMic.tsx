'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Mic, Sparkles } from 'lucide-react';
import { useAssistantStore } from '@/stores/assistantStore';

export default function FloatingMic() {
  const t = useVisitorTranslation();
  const pathname = usePathname();
  const { isSpeaking } = useAssistantStore();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduceMotion(mq.matches);
    setReduceMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (pathname === '/assistant') return null;

  const bounce = reduceMotion || !isSpeaking ? '' : 'animate-bounce';

  return (
    <div className="fixed bottom-28 right-4 z-30 hidden md:right-8 md:block">
      <Link
        href="/assistant"
        aria-label={t("Mở trợ lý Voice AI")}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-emerald-800 text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-emerald-700 active:scale-95"
        title={t("Trợ lý Voice AI")}
      >
        <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-[#f7f4ec] bg-clay-500">
          <Sparkles className="h-2.5 w-2.5 text-white" aria-hidden="true" />
        </span>
        <Mic className={`h-6 w-6 ${bounce}`} aria-hidden="true" />
      </Link>
    </div>
  );
}
