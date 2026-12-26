import React from 'react';
import { BookOpen, Play, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { CardioTraceEmblem } from './ClinicalIcons';
import { TitleEcgBackdrop } from './TitleEcgBackdrop';
import type { CareerStats, ShiftTrack } from '../game/shiftEngine';
import type { DeckStats } from '../game/spacedRepetition';

interface TitleScreenProps {
  selectedTrack: ShiftTrack;
  onSelectTrack: (track: ShiftTrack) => void;
  onStartShift: () => void;
  onOpenSrs: () => void;
  onOpenAtlas: () => void;
  careerStats: CareerStats;
  deckStats: DeckStats;
  muted: boolean;
  onToggleMute: () => void;
}

const TRACK_OPTIONS: { id: ShiftTrack; label: string }[] = [
  { id: 'all', label: 'All Cardiology' },
  { id: 'ischemia', label: 'ACS & Ischemia' },
  { id: 'arrhythmia', label: 'Arrhythmias' },
  { id: 'conduction', label: 'Blocks, Tox & Metabolic' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedTrack,
  onSelectTrack,
  onStartShift,
  onOpenSrs,
  onOpenAtlas,
  careerStats,
  deckStats,
  muted,
  onToggleMute,
}) => {
  return (
    <main className="relative w-full h-full min-h-screen overflow-hidden flex flex-col justify-between bg-[#080E14] text-[#E6EDF3]">
      {/* Live 60fps sweeping multi-lead EKG backdrop */}
      <TitleEcgBackdrop />

      {/* Top-right single utility control (Audio Mute) */}
      <div className="relative z-10 flex justify-end p-5 md:p-7">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-[#0F1923] text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>
      </div>

      {/* Left calm negative-space lockup & menu */}
      <section className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-14 flex-1 flex items-center">
        <div className="w-full max-w-[460px] flex flex-col gap-7">
          <div className="flex flex-col gap-3">
            <CardioTraceEmblem className="w-[310px] sm:w-[360px] h-auto" />
            <p className="text-[15px] leading-relaxed text-slate-300 max-w-[44ch]">
              Master high-yield 12-lead EKG patterns, bedside pitfalls, and visual diagnostic criteria through on-call cases and spaced repetition.
            </p>
          </div>

          {/* Shift Focus Track Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-slate-400">On-Call Case Focus</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0F1821] border border-slate-800">
              {TRACK_OPTIONS.map((t) => {
                const active = selectedTrack === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTrack(t.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1B2B38] text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                    aria-pressed={active}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Primary Game Mode Actions */}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onStartShift}
              className="w-full inline-flex items-center justify-between px-5 py-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-[#051811] font-semibold text-[15px] transition-all whitespace-nowrap cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Play className="w-4 h-4 fill-current" />
                Start Clinical Shift
              </span>
              <span className="font-mono text-xs opacity-80">6 Cases · Enter</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenSrs}
                className="inline-flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#111B24] hover:bg-[#172532] border border-slate-700/90 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <RotateCw className="w-4 h-4 text-amber-400" />
                  Spaced Repetition
                </span>
                <span className="font-mono text-xs tabular-nums text-amber-300">{deckStats.dueNow} due</span>
              </button>

              <button
                type="button"
                onClick={onOpenAtlas}
                className="inline-flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#111B24] hover:bg-[#172532] border border-slate-700/90 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-sky-400" />
                  Pattern Atlas
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {deckStats.total} patterns
                </span>
              </button>
            </div>
          </div>

          {/* Quiet Unboxed Progress Summary */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-400">
            <span>Best Score {careerStats.bestScore}</span>
            <span aria-hidden="true">·</span>
            <span>Mastered {deckStats.mastered}/{deckStats.total}</span>
            <span aria-hidden="true">·</span>
            <span>Retention {deckStats.retentionPct}%</span>
          </div>
        </div>
      </section>

      {/* Single flat control-hint line in bottom safe margin */}
      <footer className="relative z-10 px-6 md:px-14 pb-5 pt-2">
        <p className="text-xs font-mono text-slate-500">
          Enter Start · 1–4 Answer · C Caliper · V Visual Clues · L Focus Leads · T Paper/Monitor · M Mute · Esc Pause
        </p>
      </footer>
    </main>
  );
};
