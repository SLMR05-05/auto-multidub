'use client';

import Link from 'next/link';
import { usePlayerStore } from '@/stores/playerStore';
import { Play, Pause, X, Volume2, ChevronRight } from 'lucide-react';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';

export default function MiniPlayer() {
  const { currentPoi, isPlaying, progress, pause, resume, stop, audioMode, error } = usePlayerStore();
  const { t } = useVisitorI18n();

  if (!currentPoi) return null;

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 w-auto max-w-md md:bottom-6 md:left-auto md:right-6 md:w-96">
      <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#16241f]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
        {error && <p role="alert" className="text-xs text-amber-300">{error}</p>}
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div
            role="progressbar"
            aria-label={t('playerProgressAria')}
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-full rounded-full bg-emerald-400 transition duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link href={`/poi/${currentPoi.id}`} className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/15 text-emerald-300">
              <Volume2 className={`h-5 w-5 ${isPlaying ? 'animate-pulse' : ''}`} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="mb-0.5 flex items-center gap-1.5">
                <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {audioMode}
                </span>
                <span className="truncate text-[12px] text-white/60">{isPlaying ? t('playerPlaying') : t('playerPaused')}</span>
              </span>
              <span className="block truncate text-sm font-semibold text-white">{currentPoi.name}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-white/40" aria-hidden="true" />
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => (isPlaying ? pause() : resume())}
              className="grid h-10 w-10 place-items-center rounded-full bg-white text-slate-900 transition-transform hover:bg-slate-100 active:scale-95"
              aria-label={isPlaying ? t('playerPause') : t('playerResume')}
            >
              {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
            </button>

            <button
              type="button"
              onClick={stop}
              className="grid h-10 w-10 place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
              aria-label={t('playerClose')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
