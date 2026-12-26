import React from 'react';
import { Eye, EyeOff, Grid2X2, Maximize2, Monitor, FileText, Ruler } from 'lucide-react';
import type { CaliperMetrics, EcgDisplayTheme, EcgViewLayout } from '../game/types';

interface EcgToolbarProps {
  theme: EcgDisplayTheme;
  layout: EcgViewLayout;
  showClues: boolean;
  caliperActive: boolean;
  caliperMetrics: CaliperMetrics | null;
  clueLabel?: string;
  onToggleTheme: () => void;
  onToggleLayout: () => void;
  onToggleClues: () => void;
  onToggleCaliper: () => void;
}

export const EcgToolbar: React.FC<EcgToolbarProps> = ({
  theme,
  layout,
  showClues,
  caliperActive,
  caliperMetrics,
  clueLabel = 'Visual Clues',
  onToggleTheme,
  onToggleLayout,
  onToggleClues,
  onToggleCaliper,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#111922] border border-slate-800 rounded-lg">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleLayout();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700/80 bg-[#17222D] text-slate-200 hover:bg-[#1E2C3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-pressed={layout === 'focus'}
        >
          {layout === '12lead' ? <Maximize2 className="w-3.5 h-3.5 text-emerald-400" /> : <Grid2X2 className="w-3.5 h-3.5 text-emerald-400" />}
          <span>{layout === '12lead' ? 'Focus Leads' : '12-Lead Grid'}</span>
          <span className="font-mono text-[10px] text-slate-400">[L]</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleTheme();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700/80 bg-[#17222D] text-slate-200 hover:bg-[#1E2C3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-pressed={theme === 'monitor'}
        >
          {theme === 'paper' ? <Monitor className="w-3.5 h-3.5 text-emerald-400" /> : <FileText className="w-3.5 h-3.5 text-rose-300" />}
          <span>{theme === 'paper' ? 'Monitor Mode' : 'EKG Paper'}</span>
          <span className="font-mono text-[10px] text-slate-400">[T]</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleCaliper();
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            caliperActive
              ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
              : 'bg-[#17222D] border-slate-700/80 text-slate-200 hover:bg-[#1E2C3A]'
          }`}
          aria-pressed={caliperActive}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>Caliper</span>
          <span className="font-mono text-[10px] opacity-75">[C]</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleClues();
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showClues
              ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
              : 'bg-[#17222D] border-slate-700/80 text-slate-200 hover:bg-[#1E2C3A]'
          }`}
          aria-pressed={showClues}
        >
          {showClues ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{clueLabel}</span>
          <span className="font-mono text-[10px] opacity-75">[V]</span>
        </button>
      </div>

      {/* Live Caliper Readout or Standard Scale Stamp */}
      <div className="font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
        {caliperMetrics ? (
          <span className="text-amber-300">
            {caliperMetrics.deltaMs} ms · {caliperMetrics.largeBoxes.toFixed(2)} lg
            {caliperMetrics.rateBpm ? ` · ${caliperMetrics.rateBpm} bpm` : ''} · {caliperMetrics.deltaMv.toFixed(2)} mV
          </span>
        ) : (
          <span>25 mm/s · 10 mm/mV</span>
        )}
      </div>
    </div>
  );
};
