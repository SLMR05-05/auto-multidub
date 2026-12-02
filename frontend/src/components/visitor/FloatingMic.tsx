'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Mic, Sparkles } from 'lucide-react';
import { useAssistantStore } from '@/stores/assistantStore';

export default function FloatingMic() {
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

  // Ẩn khi đang ở chính trang Trợ lý AI (/assistant)
  if (pathname === '/assistant') return null;

  const ping = reduceMotion ? '' : 'animate-ping';
  const bounce = reduceMotion ? '' : (isSpeaking ? 'animate-bounce' : '');

  return (
    <div className="fixed bottom-36 right-4 z-30 hidden md:right-8 md:block">
      <Link
        href="/assistant"
        aria-label="Mở trợ lý Voice AI"
        className="relative group flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-500 text-white shadow-xl shadow-teal-500/30 hover:shadow-teal-500/50 hover:scale-105 active:scale-95 transition-all"
        title="Trợ lý Voice AI"
      >
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className={`absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75 ${ping}`} aria-hidden="true"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-cyan-300 items-center justify-center">
            <Sparkles className="w-2.5 h-2.5 text-slate-900" />
          </span>
        </span>
        <Mic className={`w-7 h-7 ${bounce} text-yellow-300`} aria-hidden="true" />
      </Link>
    </div>
  );
}
