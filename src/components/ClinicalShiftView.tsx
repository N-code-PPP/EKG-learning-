import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Lightbulb,
  Pause,
  ShieldAlert,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { EcgCanvas } from './EcgCanvas';
import { EcgToolbar } from './EcgToolbar';
import { VitalityHeartPip } from './ClinicalIcons';
import { MAX_VITALITY, type ShiftState } from '../game/shiftEngine';
import type {
  CaliperMetrics,
  ClinicalOption,
  EcgDisplayTheme,
  EcgPattern,
  EcgViewLayout,
} from '../game/types';

interface ClinicalShiftViewProps {
  shiftState: ShiftState;
  pattern: EcgPattern;
  theme: EcgDisplayTheme;
  layout: EcgViewLayout;
  showClues: boolean;
  caliperActive: boolean;
  paused: boolean;
  muted: boolean;
  onToggleTheme: () => void;
  onToggleLayout: () => void;
  onToggleClues: () => void;
  onToggleCaliper: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onReturnTitle: () => void;
  onAnswerDiagnosis: (option: ClinicalOption) => void;
  onAnswerManagement: (isCorrect: boolean) => void;
  onNextCase: () => void;
}

/** Deterministic option order per pattern ID so the correct answer varies cleanly across positions 1–4 */
function orderOptionsDeterministically(patternId: string, options: ClinicalOption[]): ClinicalOption[] {
  let hash = 0;
  for (let i = 0; i < patternId.length; i++) {
    hash = (hash * 31 + patternId.charCodeAt(i)) >>> 0;
  }
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export const ClinicalShiftView: React.FC<ClinicalShiftViewProps> = ({
  shiftState,
  pattern,
  theme,
  layout,
  showClues,
  caliperActive,
  paused,
  muted,
  onToggleTheme,
  onToggleLayout,
  onToggleClues,
  onToggleCaliper,
  onToggleMute,
  onPause,
  onReturnTitle,
  onAnswerDiagnosis,
  onAnswerManagement,
  onNextCase,
}) => {
  const [caliperMetrics, setCaliperMetrics] = useState<CaliperMetrics | null>(null);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [wrongFeedback, setWrongFeedback] = useState<{ label: string; explanation: string } | null>(null);
  const [diagnosisSolved, setDiagnosisSolved] = useState(false);
  const [lastPointsEarned, setLastPointsEarned] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [mgmtChoiceId, setMgmtChoiceId] = useState<string | null>(null);
  const [sysStepOpen, setSysStepOpen] = useState(false);

  // Reset per-case UI state whenever currentIndex or pattern changes
  useEffect(() => {
    setEliminatedIds([]);
    setWrongFeedback(null);
    setDiagnosisSolved(false);
    setLastPointsEarned(0);
    setMgmtChoiceId(null);
    setCaliperMetrics(null);
    setSysStepOpen(false);
  }, [pattern.id, shiftState.currentIndex]);

  const systematicSteps = useMemo(() => {
    const rhythmNote =
      pattern.id === 'afib_rvr'
        ? 'Irregularly irregular R-R'
        : pattern.id === 'mobitz_1'
          ? 'Grouped beating (regularly irregular)'
          : pattern.id === 'torsades'
            ? 'Polymorphic rapid axis twist'
            : 'Regular R-R intervals';
    const qrsNote =
      pattern.qrsMs >= 120 ? `Wide (${pattern.qrsMs} ms)` : `Narrow (${pattern.qrsMs} ms)`;
    const prNote =
      pattern.prMs === null
        ? 'No fixed 1:1 sinus PR'
        : pattern.prMs < 120
          ? `Short (${pattern.prMs} ms)`
          : pattern.prMs > 200
            ? `Prolonged (${pattern.prMs} ms)`
            : `Normal (${pattern.prMs} ms)`;
    return [
      { step: '1. Rate', value: `${pattern.heartRateBpm} bpm` },
      { step: '2. Rhythm', value: rhythmNote },
      { step: '3. P / PR', value: prNote },
      { step: '4. QRS', value: qrsNote },
      { step: '5. Key Leads', value: pattern.focusLeads.join(', ') },
    ];
  }, [pattern]);

  const orderedOptions = useMemo(
    () => orderOptionsDeterministically(pattern.id, pattern.diagnosisOptions),
    [pattern.id, pattern.diagnosisOptions]
  );

  const handleSelectDiagnosis = (opt: ClinicalOption) => {
    if (diagnosisSolved || paused || eliminatedIds.includes(opt.id)) return;

    if (opt.isCorrect) {
      const isFirstTry = shiftState.wrongAttemptsThisCase === 0;
      const nextStreak = isFirstTry ? shiftState.streak + 1 : 0;
      const pts = Math.max(
        40,
        (isFirstTry ? 200 : 80) +
          (isFirstTry ? Math.min(nextStreak - 1, 5) * 40 : 0) -
          (shiftState.hintUsedThisCase ? 40 : 0)
      );
      setLastPointsEarned(pts);
      setDiagnosisSolved(true);
      setWrongFeedback(null);
      onAnswerDiagnosis(opt);
    } else {
      setEliminatedIds((prev) => [...prev, opt.id]);
      setWrongFeedback({
        label: opt.label,
        explanation: opt.wrongExplanation,
      });
      setShakeKey((k) => k + 1);
      onAnswerDiagnosis(opt);
    }
  };

  const handleSelectManagement = (optId: string, isCorrect: boolean) => {
    if (mgmtChoiceId !== null || paused) return;
    setMgmtChoiceId(optId);
    onAnswerManagement(isCorrect);
  };

  // Keyboard shortcuts 1–4 for answers & Enter for next case
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (!diagnosisSolved) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const opt = orderedOptions[idx];
          if (opt) {
            e.preventDefault();
            handleSelectDiagnosis(opt);
          }
        }
      } else {
        if (mgmtChoiceId === null && ['1', '2', '3'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const mOpt = pattern.managementQuestion.options[idx];
          if (mOpt) {
            e.preventDefault();
            handleSelectManagement(mOpt.id, mOpt.isCorrect);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          onNextCase();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const mgmtSelected = pattern.managementQuestion.options.find((o) => o.id === mgmtChoiceId);

  return (
    <div className="w-full min-h-screen lg:h-screen flex flex-col bg-[#0B1117] text-[#E6EDF3] lg:overflow-hidden">
      {/* Compact Perimeter Telemetry HUD Strip */}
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
          <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
            Case {shiftState.currentIndex + 1} of {shiftState.caseQueue.length}
          </span>
        </div>

        {/* Vitality Sockets + Tabular Score & Streak */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-1.5" aria-label={`Patient stability ${shiftState.vitality} of ${MAX_VITALITY}`}>
            <span className="hidden sm:inline text-[11px] font-mono text-slate-400 mr-1">STABILITY</span>
            {Array.from({ length: MAX_VITALITY }).map((_, i) => {
              const pipState =
                i < shiftState.vitality
                  ? 'full'
                  : i === shiftState.vitality && shiftState.wrongAttemptsThisCase > 0
                    ? 'cracked'
                    : 'empty';
              return <VitalityHeartPip key={i} index={i} state={pipState} />;
            })}
          </div>

          <div className="flex items-center gap-4 font-mono tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] text-slate-400">SCORE</span>
              <span className="text-lg font-semibold text-emerald-300" data-testid="shift-score">
                {Math.round(shiftState.score)}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] text-slate-400">STREAK</span>
              <span className="text-lg font-semibold text-amber-300" data-testid="shift-streak">
                {shiftState.streak}×
              </span>
            </div>
          </div>

          {/* Square Utility Controls */}
          <div className="flex items-center gap-1.5">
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
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause shift"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-slate-700/80 bg-[#141F2A] text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Zone Clinical Workstation */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        {/* Left Zone (8 cols): EKG Stage + Toolbar + Visual Clue Strip */}
        <section className="lg:col-span-8 flex flex-col gap-2.5 min-h-[380px] lg:min-h-0">
          <EcgToolbar
            theme={theme}
            layout={layout}
            showClues={showClues}
            caliperActive={caliperActive}
            caliperMetrics={caliperMetrics}
            clueLabel={diagnosisSolved ? 'Visual Clues' : showClues ? 'Clue Active' : 'Visual Clue Hint'}
            onToggleTheme={onToggleTheme}
            onToggleLayout={onToggleLayout}
            onToggleClues={onToggleClues}
            onToggleCaliper={onToggleCaliper}
          />

          <div className="flex-1 min-h-[300px] lg:min-h-0">
            <EcgCanvas
              pattern={pattern}
              theme={theme}
              layout={layout}
              showClues={showClues}
              caliperActive={caliperActive}
              paused={paused}
              onCaliperChange={setCaliperMetrics}
            />
          </div>

          {/* Contextual Visual Clue Memory Anchor Strip */}
          {showClues && (
            <div className="shrink-0 rounded-lg bg-[#1A160D] border border-amber-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 animate-pop">
              <div className="flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <span className="font-semibold text-amber-200">{pattern.visualClue.headline}: </span>
                  <span className="text-amber-100/90">{pattern.visualClue.calloutText}</span>
                </div>
              </div>
              <span className="font-mono text-[11px] text-amber-300/80 whitespace-nowrap">
                Key Leads: {pattern.visualClue.targetLeads.join(', ')}
              </span>
            </div>
          )}
        </section>

        {/* Right Zone (4 cols): Clinical Vignette, Diagnostic Choices & Instant Feedback */}
        <aside className="lg:col-span-4 flex flex-col gap-3 min-h-0 lg:overflow-y-auto clinical-scroll pr-0.5">
          {/* Patient Clinical Vignette */}
          <div className="rounded-lg bg-[#111922] border border-slate-800 p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-200">{pattern.vignette.patient}</span>
              <span className="font-mono">{pattern.difficulty}</span>
            </div>
            <h1 className="mt-1.5 text-base font-display font-semibold text-slate-100 leading-snug">
              {pattern.vignette.chiefComplaint}
            </h1>
            <p className="mt-2 font-mono text-xs tabular-nums text-emerald-300/90">
              {pattern.vignette.vitals}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {pattern.vignette.context}
            </p>
          </div>

          {/* Instant Wrong-Answer Diagnostic Feedback */}
          {wrongFeedback && !diagnosisSolved && (
            <div
              key={shakeKey}
              role="alert"
              className="rounded-lg bg-[#231216] border border-rose-500/50 p-4 animate-shake"
            >
              <div className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-rose-200">
                    Not {wrongFeedback.label} — Visual Clues Illuminated
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-rose-100/90">
                    {wrongFeedback.explanation}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Phase 1: Diagnosis Selection + Optional 5-Step Systematic Read Coach */}
          {!diagnosisSolved ? (
            <>
              <div className="rounded-lg bg-[#111922] border border-slate-800 p-3.5">
                <button
                  type="button"
                  onClick={() => setSysStepOpen((v) => !v)}
                  aria-expanded={sysStepOpen}
                  className="w-full flex items-center justify-between text-xs font-medium text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                    5-Step Systematic Read Coach
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {sysStepOpen ? 'Hide' : 'Inspect Measurements'}
                  </span>
                </button>
                {sysStepOpen && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800 grid grid-cols-1 gap-1.5 text-xs animate-pop">
                    {systematicSteps.map((row) => (
                      <div key={row.step} className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">{row.step}</span>
                        <span className="font-mono tabular-nums text-slate-200">{row.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-[#111922] border border-slate-800 p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-display font-semibold text-slate-100">
                    Primary EKG Diagnosis
                  </h2>
                  <span className="font-mono text-[11px] text-slate-400">Keys 1–4</span>
                </div>

                <div className="flex flex-col gap-2">
                  {orderedOptions.map((opt, idx) => {
                    const isEliminated = eliminatedIds.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isEliminated}
                        onClick={() => handleSelectDiagnosis(opt)}
                        className={`w-full text-left px-3.5 py-3 rounded-lg border text-sm transition-colors flex items-start gap-3 ${
                          isEliminated
                            ? 'bg-[#191114] border-rose-900/60 text-slate-500 line-through cursor-not-allowed'
                            : 'bg-[#16212C] hover:bg-[#1D2B38] border-slate-700/80 hover:border-emerald-500/50 text-slate-100 cursor-pointer'
                        }`}
                      >
                        <span
                          className={`font-mono text-xs mt-0.5 shrink-0 ${
                            isEliminated ? 'text-rose-500' : 'text-emerald-400'
                          }`}
                        >
                          {idx + 1}.
                        </span>
                        <span className="leading-snug">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Phase 2: Diagnosis Confirmed + Bedside Action + Criteria, Pearl & Pitfall */
            <div className="flex flex-col gap-3 animate-pop">
              {/* Confirmed Banner */}
              <div className="rounded-lg bg-[#0F241C] border border-emerald-500/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Diagnosis Confirmed</span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-emerald-300">
                    +{lastPointsEarned} XP
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-display font-bold text-slate-50">
                  {pattern.name}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-amber-200/95">
                  Memory Hook: {pattern.visualClue.memoryHook}
                </p>
              </div>

              {/* Practical Bedside Action / Pitfall Check */}
              <div className="rounded-lg bg-[#111922] border border-slate-800 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-sky-300">
                    Bedside Action Check (+75 XP Bonus)
                  </h3>
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-200 leading-relaxed">
                  {pattern.managementQuestion.prompt}
                </p>

                <div className="mt-2.5 flex flex-col gap-2">
                  {pattern.managementQuestion.options.map((mOpt, idx) => {
                    const isPicked = mgmtChoiceId === mOpt.id;
                    const showOutcome = mgmtChoiceId !== null;
                    let cls =
                      'bg-[#16212C] hover:bg-[#1D2B38] border-slate-700/80 text-slate-200 cursor-pointer';
                    if (showOutcome) {
                      if (mOpt.isCorrect) {
                        cls = 'bg-emerald-950/70 border-emerald-500/60 text-emerald-100';
                      } else if (isPicked) {
                        cls = 'bg-rose-950/70 border-rose-500/60 text-rose-200';
                      } else {
                        cls = 'bg-[#101820] border-slate-800 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={mOpt.id}
                        type="button"
                        disabled={showOutcome}
                        onClick={() => handleSelectManagement(mOpt.id, mOpt.isCorrect)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs leading-snug transition-colors flex items-start gap-2.5 ${cls}`}
                      >
                        <span className="font-mono text-[11px] opacity-75 shrink-0">{idx + 1}.</span>
                        <span>{mOpt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {mgmtSelected && (
                  <p
                    className={`mt-2.5 text-xs leading-relaxed ${
                      mgmtSelected.isCorrect ? 'text-emerald-300' : 'text-amber-200'
                    }`}
                  >
                    {mgmtSelected.isCorrect ? 'Correct (+75 XP): ' : 'Clinical Rationale: '}
                    {mgmtSelected.rationale}
                  </p>
                )}
              </div>

              {/* Practical Pearls & Pitfalls Summary */}
              <div className="rounded-lg bg-[#111922] border border-slate-800 p-4 flex flex-col gap-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-300">Clinical Pearl</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{pattern.pearl}</p>
                </div>
                <div className="h-px bg-slate-800" />
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    High-Stakes Pitfall
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{pattern.pitfall}</p>
                </div>
                <div className="h-px bg-slate-800" />
                <div>
                  <div className="text-xs font-semibold text-slate-200">Key Criteria</div>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-300 list-disc pl-4">
                    {pattern.criteria.slice(0, 3).map((c, i) => (
                      <li key={i} className="leading-relaxed">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={onNextCase}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#051811] font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>
                  {shiftState.currentIndex + 1 >= shiftState.caseQueue.length
                    ? 'Complete Shift & View Rank'
                    : 'Next Clinical Case'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Subtle Safety Note when at 1 Stability Pip */}
          {shiftState.vitality === 1 && !diagnosisSolved && (
            <div className="rounded-lg bg-[#221417] border border-rose-500/40 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-200">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Critical stability: 1 remaining error ends the shift. Use Caliper [C] or Clue [V].</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
