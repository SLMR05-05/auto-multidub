'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import Link from 'next/link';
import { usePlayerStore } from '@/stores/playerStore';
import { Play, Pause, X, Volume2, ChevronRight, RotateCcw } from 'lucide-react';

function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export default function MiniPlayer() {
  const t = useVisitorTranslation();
  const { currentPoi, isPlaying, progress, currentTime, duration, pause, resume, stop, seek, audioMode, error } = usePlayerStore();

  if (!currentPoi) return null;
  const finished = progress >= 100 && !isPlaying;
  const percent = Math.floor(progress);
  const recorded = audioMode === 'PRERECORDED' && duration > 0;
  const label = t('Tiến độ phát âm thanh');

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 w-auto max-w-md md:bottom-6 md:left-auto md:right-6 md:w-96">
      <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#16241f]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
        {error && <p role="alert" className="text-xs text-amber-300">{t.known(error)}</p>}
        <div className="flex items-center gap-2 text-[12px] font-medium tabular-nums text-emerald-50">
          <span>{clock(currentTime)}</span>
          {recorded ? (
            <input
              type="range" aria-label={label} min={0} max={duration} step={0.1}
              value={Math.min(currentTime, duration)}
              onChange={(event) => seek(event.currentTarget.valueAsNumber)}
              className="h-2 min-w-0 flex-1 cursor-pointer accent-emerald-400"
            />
          ) : (
            <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-200 ease-linear"
                style={{ width: progress + '%' }} />
            </div>
          )}
          <span className="min-w-8 text-right">{recorded ? clock(duration) : percent + '%'}</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link href={`/poi/${currentPoi.id}`} className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/15 text-emerald-300">
              <Volume2 className={`h-5 w-5 ${isPlaying ? 'animate-pulse' : ''}`} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="mb-0.5 flex items-center gap-1.5">
                <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {audioMode === 'PRERECORDED' ? t("Audio thu âm") : currentPoi.translations?.[0]?.narrationScript ? 'TTS' : t("Chưa có bản dịch")} · {t.language.toUpperCase()}
                </span>
                <span className="truncate text-[12px] text-white/60">{finished ? t("Đã phát xong") : isPlaying ? t("Đang phát") : t("Đã tạm dừng")}</span>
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
              aria-label={finished ? t("Phát lại") : isPlaying ? t("Tạm dừng thuyết minh") : t("Phát tiếp thuyết minh")}
            >
              {finished ? <RotateCcw className="h-4 w-4" /> : isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
            </button>

            <button
              type="button"
              onClick={stop}
              className="grid h-10 w-10 place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
              aria-label={t("Đóng trình phát")}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
