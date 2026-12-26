import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  GitCompareArrows,
  Lightbulb,
  Play,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EcgCanvas } from './EcgCanvas';
import { EcgToolbar } from './EcgToolbar';
import { EKG_PATTERNS, PATTERN_BY_ID } from '../data/ekgPatterns';
import { getCardMasteryBucket } from '../game/spacedRepetition';
import type {
  CaliperMetrics,
  EcgDisplayTheme,
  EcgViewLayout,
  PatternCategory,
  PatternId,
  SrsCardState,
} from '../game/types';

interface PatternAtlasViewProps {
  deck: Record<PatternId, SrsCardState>;
  theme: EcgDisplayTheme;
  layout: EcgViewLayout;
  caliperActive: boolean;
  muted: boolean;
  onToggleTheme: () => void;
  onToggleLayout: () => void;
  onToggleCaliper: () => void;
  onToggleMute: () => void;
  onQueueForReview: (patternId: PatternId) => void;
  onReturnTitle: () => void;
  onStartShift: () => void;
  onOpenSrs: () => void;
}

const CATEGORIES: { id: 'all' | PatternCategory; label: string }[] = [
  { id: 'all', label: `All (${EKG_PATTERNS.length})` },
  { id: 'ischemia', label: 'Ischemia' },
  { id: 'arrhythmia', label: 'Arrhythmias' },
  { id: 'conduction', label: 'Conduction' },
  { id: 'emergency', label: 'Tox & Metabolic' },
];

export const PatternAtlasView: React.FC<PatternAtlasViewProps> = ({
  deck,
  theme,
  layout,
  caliperActive,
  muted,
  onToggleTheme,
  onToggleLayout,
  onToggleCaliper,
  onToggleMute,
  onQueueForReview,
  onReturnTitle,
  onStartShift,
  onOpenSrs,
}) => {
  const [category, setCategory] = useState<'all' | PatternCategory>('all');
  const [selectedId, setSelectedId] = useState<PatternId>('anterior_stemi');
  const [showClues, setShowClues] = useState(true);
  const [compareMimic, setCompareMimic] = useState(false);
  const [caliperMetrics, setCaliperMetrics] = useState<CaliperMetrics | null>(null);
  const [queuedNotice, setQueuedNotice] = useState<PatternId | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setShowClues((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(
    () =>
      category === 'all'
        ? EKG_PATTERNS
        : EKG_PATTERNS.filter((p) => p.category === category),
    [category]
  );

  const activePattern =
    filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? EKG_PATTERNS[0];
  const mimicPattern = PATTERN_BY_ID[activePattern.mimicId] ?? null;

  const handleQueue = () => {
    onQueueForReview(activePattern.id);
    setQueuedNotice(activePattern.id);
  };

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
          <span className="text-xs font-medium text-sky-300 whitespace-nowrap">
            Visual Pattern Atlas
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onStartShift}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#051811] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Clinical Shift
          </button>
          <button
            type="button"
            onClick={onOpenSrs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141F2A] hover:bg-[#1B2A38] border border-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-amber-400" />
            SRS Deck
          </button>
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

      {/* Two-Column Atlas Layout */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4">
        {/* Left Pattern Selector Sidebar */}
        <aside className="lg:w-80 shrink-0 flex flex-col gap-2.5 min-h-0 bg-[#101820] border border-slate-800 rounded-lg p-3">
          {/* Interactive Category Filter Tabs */}
          <div className="flex flex-wrap gap-1 p-1 rounded-md bg-[#0B1117] border border-slate-800/80">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    const nextList =
                      cat.id === 'all'
                        ? EKG_PATTERNS
                        : EKG_PATTERNS.filter((p) => p.category === cat.id);
                    if (nextList[0] && !nextList.some((p) => p.id === selectedId)) {
                      setSelectedId(nextList[0].id);
                    }
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1D2D3B] text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  aria-pressed={active}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0 max-h-56 lg:max-h-none overflow-y-auto clinical-scroll flex flex-col gap-1">
            {filtered.map((p) => {
              const isSelected = p.id === activePattern.id;
              const bucket = getCardMasteryBucket(deck[p.id]);
              const bucketText =
                bucket === 'mastered'
                  ? 'Mastered'
                  : bucket === 'review'
                    ? 'Reviewing'
                    : bucket === 'learning'
                      ? 'Learning'
                      : 'Unseen';

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    setQueuedNotice(null);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#172633] border-emerald-500/50 text-slate-50'
                      : 'bg-transparent border-transparent hover:bg-[#15202B] text-slate-300'
                  }`}
                >
                  <div className="text-sm font-medium leading-snug">{p.shortName}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400">
                    <span>HR {p.heartRateBpm}</span>
                    <span aria-hidden="true">·</span>
                    <span>QRS {p.qrsMs}ms</span>
                    <span aria-hidden="true">·</span>
                    <span className={bucket === 'mastered' ? 'text-emerald-400' : 'text-slate-400'}>
                      {bucketText}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Interactive Waveform & Memorization Lab */}
        <section className="flex-1 min-w-0 flex flex-col gap-3 min-h-0 lg:overflow-y-auto clinical-scroll pr-0.5">
          {/* Header Row */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span>{activePattern.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activePattern.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  HR {activePattern.heartRateBpm} bpm · PR {activePattern.prMs ? `${activePattern.prMs}ms` : 'N/A'} · QRS {activePattern.qrsMs}ms · QTc {activePattern.qtcMs}ms
                </span>
              </div>
              <h1 className="mt-0.5 text-2xl font-display font-bold text-slate-50">
                {activePattern.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mimicPattern && (
                <button
                  type="button"
                  onClick={() => setCompareMimic((v) => !v)}
                  aria-pressed={compareMimic}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    compareMimic
                      ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                      : 'bg-[#16222E] hover:bg-[#1D2D3C] border-slate-700 text-slate-200'
                  }`}
                >
                  <GitCompareArrows className="w-3.5 h-3.5 text-sky-400" />
                  <span>
                    {compareMimic
                      ? `Comparing vs. ${mimicPattern.shortName}`
                      : `Compare Mimic (${mimicPattern.shortName})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleQueue}
                className="px-3.5 py-2 rounded-md bg-[#16222E] hover:bg-[#1D2D3C] border border-amber-500/40 text-amber-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                {queuedNotice === activePattern.id
                  ? 'Queued as Due in Spaced Repetition'
                  : 'Flag for Spaced Repetition'}
              </button>
            </div>
          </div>

          <EcgToolbar
            theme={theme}
            layout={compareMimic ? 'focus' : layout}
            showClues={showClues}
            caliperActive={caliperActive}
            caliperMetrics={caliperMetrics}
            clueLabel="Visual Clues"
            onToggleTheme={onToggleTheme}
            onToggleLayout={() => {
              if (compareMimic) setCompareMimic(false);
              onToggleLayout();
            }}
            onToggleClues={() => setShowClues((v) => !v)}
            onToggleCaliper={onToggleCaliper}
          />

          {/* Interactive 12-Lead / Focus / Mimic Comparator Canvas */}
          <div className="h-[340px] lg:h-[380px] shrink-0">
            <EcgCanvas
              pattern={activePattern}
              comparePattern={compareMimic ? mimicPattern : null}
              theme={theme}
              layout={layout}
              showClues={showClues}
              caliperActive={caliperActive}
              onCaliperChange={setCaliperMetrics}
            />
          </div>

          {/* Mimic Contrast Banner when Comparing Side-by-Side, otherwise Visual Memory Anchor */}
          {compareMimic && mimicPattern ? (
            <div className="rounded-lg bg-[#0F1D29] border border-sky-500/45 p-4 flex items-start gap-3 animate-pop">
              <GitCompareArrows className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-sky-300">
                  Bedside Differentiator — {activePattern.shortName} vs. {mimicPattern.shortName}
                </div>
                <p className="mt-1 text-sm text-sky-100 leading-relaxed">
                  {activePattern.mimicContrast}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-[#1A160D] border border-amber-500/40 p-4 flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-amber-300">
                  Visual Memory Clue — {activePattern.visualClue.headline}
                </div>
                <p className="mt-1 text-sm text-amber-100 leading-relaxed">
                  {activePattern.visualClue.memoryHook}
                </p>
              </div>
            </div>
          )}

          {/* 3-Column Criteria, Pearl, Pitfall Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pb-2">
            <div className="rounded-lg bg-[#111922] border border-slate-800 p-4">
              <h2 className="text-xs font-semibold text-slate-200">Diagnostic Criteria</h2>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                {activePattern.criteria.map((c, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg bg-[#111922] border border-slate-800 p-4">
              <h2 className="text-xs font-semibold text-emerald-300">Clinical Pearl</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {activePattern.pearl}
              </p>
            </div>

            <div className="rounded-lg bg-[#111922] border border-slate-800 p-4">
              <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                High-Stakes Pitfall
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {activePattern.pitfall}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
