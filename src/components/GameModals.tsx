import React from 'react';
import { Award, Play, RotateCcw, RotateCw, ShieldAlert } from 'lucide-react';
import { PATTERN_BY_ID } from '../data/ekgPatterns';
import type { ShiftSnapshot } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050A0F]/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#111922] border border-slate-700 p-6 shadow-2xl animate-pop">
        <h2 id="pause-modal-title" className="text-2xl font-display font-bold text-slate-100">
          Shift Paused
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Telemetry sweep paused. Resume your cases or switch training modes.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#051811] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Shift
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#182430] hover:bg-[#1F2F3E] border border-slate-700 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Shift
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-transparent hover:bg-slate-800/60 border border-slate-800 text-slate-300 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface ShiftSummaryModalProps {
  snapshot: ShiftSnapshot;
  onPlayAgain: () => void;
  onOpenSrs: () => void;
  onReturnTitle: () => void;
}

export const ShiftSummaryModal: React.FC<ShiftSummaryModalProps> = ({
  snapshot,
  onPlayAgain,
  onOpenSrs,
  onReturnTitle,
}) => {
  const isVictory = snapshot.outcome === 'victory';
  const accuracyPct =
    snapshot.totalCases > 0 ? Math.round((snapshot.correctFirstTry / snapshot.totalCases) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-labelledby="summary-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#111922] border border-slate-700 p-6 sm:p-7 shadow-2xl animate-pop">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border ${
              isVictory
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
            }`}
          >
            {isVictory ? <Award className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div>
            <p className="text-xs font-mono text-slate-400">
              {isVictory ? 'ON-CALL SHIFT CLEARED' : 'SHIFT INTERRUPTED · STABILITY DEPLETED'}
            </p>
            <h2 id="summary-modal-title" className="text-2xl font-display font-bold text-slate-100 mt-0.5">
              {snapshot.rank}
            </h2>
          </div>
        </div>

        {/* 3 Tabular Mastery Metrics */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3.5">
            <div className="text-[11px] font-mono text-slate-400">SCORE / BEST</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-emerald-300">
              {snapshot.score}
              <span className="text-xs text-slate-500 font-normal"> / {snapshot.bestScore}</span>
            </div>
          </div>

          <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3.5">
            <div className="text-[11px] font-mono text-slate-400">FIRST-TRY</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-slate-100">
              {accuracyPct}%
              <span className="text-xs text-slate-500 font-normal">
                {' '}
                ({snapshot.correctFirstTry}/{snapshot.totalCases})
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3.5">
            <div className="text-[11px] font-mono text-slate-400">MAX STREAK</div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-amber-300">
              {snapshot.maxStreak}×
            </div>
          </div>
        </div>

        {/* Missed Patterns Queue Notice */}
        {snapshot.missedPatterns.length > 0 && (
          <div className="mt-5 rounded-lg bg-[#0C131A] border border-slate-800 p-3.5">
            <div className="text-xs font-medium text-amber-300">
              Queued for Spaced Repetition Review
            </div>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              {snapshot.missedPatterns
                .map((id) => PATTERN_BY_ID[id]?.shortName ?? id)
                .join(' · ')}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#051811] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {isVictory ? 'Next Shift' : 'Try Again'}
          </button>

          {snapshot.missedPatterns.length > 0 && (
            <button
              type="button"
              onClick={onOpenSrs}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#182430] hover:bg-[#1F2F3E] border border-amber-500/40 text-amber-200 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              Drill Missed Cards
            </button>
          )}

          <button
            type="button"
            onClick={onReturnTitle}
            className="px-4 py-3 rounded-lg bg-transparent hover:bg-slate-800/60 border border-slate-800 text-slate-300 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
};
