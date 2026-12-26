import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Eye,
  Lightbulb,
  Play,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EcgCanvas } from './EcgCanvas';
import { EcgToolbar } from './EcgToolbar';
import { PATTERN_BY_ID } from '../data/ekgPatterns';
import {
  formatIntervalPreview,
  type DeckStats,
} from '../game/spacedRepetition';
import type {
  CaliperMetrics,
  EcgDisplayTheme,
  EcgViewLayout,
  PatternId,
  SrsCardState,
  SrsRating,
} from '../game/types';

interface SpacedRepetitionViewProps {
  deck: Record<PatternId, SrsCardState>;
  deckStats: DeckStats;
  queue: PatternId[];
  theme: EcgDisplayTheme;
  layout: EcgViewLayout;
  caliperActive: boolean;
  muted: boolean;
  onToggleTheme: () => void;
  onToggleLayout: () => void;
  onToggleCaliper: () => void;
  onToggleMute: () => void;
  onRateCard: (patternId: PatternId, rating: SrsRating) => void;
  onStartExtraPractice: () => void;
  onReturnTitle: () => void;
  onStartShift: () => void;
}

const RATING_BUTTONS: {
  rating: SrsRating;
  keyHint: string;
  label: string;
  toneClass: string;
}[] = [
  {
    rating: 'again',
    keyHint: '1',
    label: 'Again',
    toneClass: 'border-rose-500/50 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200',
  },
  {
    rating: 'hard',
    keyHint: '2',
    label: 'Hard',
    toneClass: 'border-amber-500/50 bg-amber-950/50 hover:bg-amber-900/60 text-amber-200',
  },
  {
    rating: 'good',
    keyHint: '3',
    label: 'Good',
    toneClass: 'border-emerald-500/50 bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200',
  },
  {
    rating: 'easy',
    keyHint: '4',
    label: 'Easy',
    toneClass: 'border-sky-500/50 bg-sky-950/50 hover:bg-sky-900/60 text-sky-200',
  },
];

export const SpacedRepetitionView: React.FC<SpacedRepetitionViewProps> = ({
  deck,
  deckStats,
  queue,
  theme,
  layout,
  caliperActive,
  muted,
  onToggleTheme,
  onToggleLayout,
  onToggleCaliper,
  onToggleMute,
  onRateCard,
  onStartExtraPractice,
  onReturnTitle,
  onStartShift,
}) => {
  const [revealed, setRevealed] = useState(false);
  const [manualClues, setManualClues] = useState(false);
  const [showStem, setShowStem] = useState(false);
  const [caliperMetrics, setCaliperMetrics] = useState<CaliperMetrics | null>(null);
  const [reviewedThisSession, setReviewedThisSession] = useState(0);

  const activePatternId = queue[0] ?? null;
  const pattern = activePatternId ? PATTERN_BY_ID[activePatternId] : null;
  const card = activePatternId ? deck[activePatternId] : null;

  useEffect(() => {
    setRevealed(false);
    setManualClues(false);
    setShowStem(false);
    setCaliperMetrics(null);
  }, [activePatternId]);

  const handleReveal = () => {
    setRevealed(true);
    setManualClues(true);
  };

  const handleGrade = (rating: SrsRating) => {
    if (!activePatternId) return;
    setReviewedThisSession((c) => c + 1);
    onRateCard(activePatternId, rating);
  };

  // Keyboard shortcuts: Space reveals card, V toggles visual clues, 1-4 grades SM-2 card
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activePatternId) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setManualClues((v) => !v);
        return;
      }

      if (!revealed && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        handleReveal();
      } else if (revealed) {
        const map: Record<string, SrsRating> = {
          '1': 'again',
          '2': 'hard',
          '3': 'good',
          '4': 'easy',
        };
        const r = map[e.key];
        if (r) {
          e.preventDefault();
          handleGrade(r);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="w-full min-h-screen lg:h-screen flex flex-col bg-[#0B1117] text-[#E6EDF3] lg:overflow-hidden">
      {/* Top Perimeter Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#0E161E] border-b border-slate-800/90">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-slate-100 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            CardioTrace
          </button>
          <span className="text-slate-700" aria-hidden="true">/</span>
          <span className="text-xs font-medium text-amber-300 whitespace-nowrap">
            Spaced Repetition (SM-2)
          </span>
        </div>

        {/* Unboxed Tabular Retention Metrics */}
        <div className="flex items-center gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-300">
            <span className="text-amber-300" data-testid="srs-due-count">
              Due {queue.length}
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>Mastered {deckStats.mastered}/{deckStats.total}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>Retention {deckStats.retentionPct}%</span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-slate-400">Session {reviewedThisSession}</span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-slate-700/80 bg-[#141F2A] text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Empty Queue Completion State */}
      {!pattern || !card ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-xl bg-[#111922] border border-slate-800 p-7 text-center animate-pop">
            <div className="mx-auto w-12 h-12 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="mt-4 text-2xl font-display font-bold text-slate-100">
              All Due EKG Cards Reviewed
            </h1>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Your SM-2 memory schedule is up to date. Cards will resurface automatically right before your retention curve decays.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 text-left">
              <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3">
                <div className="text-[11px] font-mono text-slate-400">REVIEWED</div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-emerald-300">
                  {reviewedThisSession}
                </div>
              </div>
              <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3">
                <div className="text-[11px] font-mono text-slate-400">MASTERED</div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-slate-100">
                  {deckStats.mastered}/{deckStats.total}
                </div>
              </div>
              <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3">
                <div className="text-[11px] font-mono text-slate-400">RETENTION</div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums text-amber-300">
                  {deckStats.retentionPct}%
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onStartExtraPractice}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#051811] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                Practice Extra Deck (All {deckStats.total})
              </button>
              <button
                type="button"
                onClick={onStartShift}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#182430] hover:bg-[#1F2F3E] border border-slate-700 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start Clinical Shift
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Active Spaced Repetition Recall Stage */
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
          <section className="lg:col-span-8 flex flex-col gap-2.5 min-h-[380px] lg:min-h-0">
            <EcgToolbar
              theme={theme}
              layout={layout}
              showClues={manualClues}
              caliperActive={caliperActive}
              caliperMetrics={caliperMetrics}
              clueLabel="Visual Clues"
              onToggleTheme={onToggleTheme}
              onToggleLayout={onToggleLayout}
              onToggleClues={() => setManualClues((v) => !v)}
              onToggleCaliper={onToggleCaliper}
            />

            <div className="flex-1 min-h-[300px] lg:min-h-0">
              <EcgCanvas
                pattern={pattern}
                theme={theme}
                layout={layout}
                showClues={manualClues}
                caliperActive={caliperActive}
                onCaliperChange={setCaliperMetrics}
              />
            </div>

            {manualClues && (
              <div className="shrink-0 rounded-lg bg-[#1A160D] border border-amber-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 animate-pop">
                <div className="flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <span className="font-semibold text-amber-200">{pattern.visualClue.headline}: </span>
                    <span className="text-amber-100/90">{pattern.visualClue.calloutText}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Right Panel: Active Recall Prompt or SM-2 Answer & Grading */}
          <aside className="lg:col-span-4 flex flex-col gap-3 min-h-0 lg:overflow-y-auto clinical-scroll pr-0.5">
            {!revealed ? (
              <div className="rounded-lg bg-[#111922] border border-slate-800 p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>ACTIVE RECALL CARD</span>
                  <span>
                    Ease {card.easeFactor.toFixed(2)} · Reps {card.repetitions}
                  </span>
                </div>

                <div>
                  <h1 className="text-xl font-display font-bold text-slate-100">
                    Interpret This 12-Lead EKG
                  </h1>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    Mentally name the primary diagnosis, key diagnostic criteria, and the #1 bedside pitfall before flipping the card.
                  </p>
                </div>

                {/* Systematic 5-Step Read Prompt */}
                <div className="rounded-lg bg-[#0C131A] border border-slate-800 p-3.5 text-xs text-slate-300 space-y-1.5">
                  <div className="font-semibold text-slate-200">Rapid Clinical Checklist</div>
                  <div>1. Rate &amp; Rhythm regularity (use Caliper [C])</div>
                  <div>2. P waves &amp; PR relationship (constant, lengthening, or absent?)</div>
                  <div>3. QRS width (&lt;120 ms narrow vs. wide?)</div>
                  <div>4. ST-segment shape &amp; reciprocal mirrors</div>
                  <div>5. T-wave morphology (biphasic, tented, or hyperacute?)</div>
                </div>

                {/* Optional Clinical Context Reveal */}
                {showStem ? (
                  <div className="rounded-lg bg-[#15202B] border border-slate-700/80 p-3.5 text-xs text-slate-300 animate-pop">
                    <div className="font-medium text-slate-100">{pattern.vignette.patient}</div>
                    <p className="mt-1">{pattern.vignette.chiefComplaint}</p>
                    <p className="mt-1 font-mono text-emerald-300/90">{pattern.vignette.vitals}</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowStem(true)}
                    className="self-start text-xs font-medium text-sky-400 hover:text-sky-300 underline underline-offset-4 cursor-pointer"
                  >
                    Show patient clinical vignette
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleReveal}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#051811] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  Reveal Criteria &amp; Visual Clues
                  <span className="font-mono text-xs opacity-75 ml-1">[Space]</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 animate-pop">
                {/* Answer Header + Memory Hook */}
                <div className="rounded-lg bg-[#111922] border border-emerald-500/40 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{pattern.categoryLabel}</span>
                    <span className="font-mono tabular-nums">
                      HR {pattern.heartRateBpm} · QRS {pattern.qrsMs}ms
                    </span>
                  </div>
                  <h1 className="mt-1 text-xl font-display font-bold text-slate-50">
                    {pattern.name}
                  </h1>
                  <p className="mt-2 text-xs leading-relaxed text-amber-200">
                    Visual Anchor: {pattern.visualClue.memoryHook}
                  </p>
                </div>

                {/* Criteria, Pearl & Pitfall */}
                <div className="rounded-lg bg-[#111922] border border-slate-800 p-4 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Diagnostic Criteria</div>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-300 list-disc pl-4">
                      {pattern.criteria.map((c, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="h-px bg-slate-800" />
                  <div>
                    <div className="text-xs font-semibold text-emerald-300">Clinical Pearl</div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{pattern.pearl}</p>
                  </div>

                  <div className="h-px bg-slate-800" />
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Watch-Out Pitfall
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{pattern.pitfall}</p>
                  </div>
                </div>

                {/* SM-2 Self-Rating Controls */}
                <div className="rounded-lg bg-[#111922] border border-slate-800 p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold text-slate-200">
                      Rate Your Recall (SM-2 Schedule)
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">Keys 1–4</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {RATING_BUTTONS.map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => handleGrade(btn.rating)}
                        className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-lg border transition-colors cursor-pointer ${btn.toneClass}`}
                      >
                        <span className="text-xs font-semibold whitespace-nowrap">
                          {btn.keyHint}. {btn.label}
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] opacity-85 tabular-nums">
                          {formatIntervalPreview(card, btn.rating)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
