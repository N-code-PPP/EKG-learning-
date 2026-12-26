import React, { useEffect, useRef } from 'react';
import {
  computeCaliperMetrics,
  getIndependentPTimes,
  getPatternBeatEvents,
  sampleEcgLead,
  type BeatEvent,
} from '../game/ecgMath';
import { telemetryAudio } from '../game/audio';
import type { CaliperMetrics, EcgDisplayTheme, EcgPattern, EcgViewLayout, LeadName } from '../game/types';

interface EcgCanvasProps {
  pattern: EcgPattern;
  comparePattern?: EcgPattern | null;
  theme: EcgDisplayTheme;
  layout: EcgViewLayout;
  showClues: boolean;
  caliperActive: boolean;
  paused?: boolean;
  onCaliperChange?: (metrics: CaliperMetrics | null) => void;
}

interface CaliperDrag {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const ROW_LEADS: LeadName[][] = [
  ['I', 'aVR', 'V1', 'V4'],
  ['II', 'aVL', 'V2', 'V5'],
  ['III', 'aVF', 'V3', 'V6'],
];

interface ScaleParams {
  padLeft: number;
  padRight: number;
  usableW: number;
  totalSec: number;
  pxPerSec: number;
  pxPerMm: number;
  pxPerMv: number;
}

function getScaleParams(w: number, h: number, currentLayout: EcgViewLayout): ScaleParams {
  if (currentLayout === '12lead') {
    const padLeft = 30;
    const padRight = 14;
    const usableW = Math.max(200, w - padLeft - padRight);
    const totalSec = 10.0;
    const pxPerSec = usableW / totalSec;
    const pxPerMm = pxPerSec / 25;
    const pxPerMv = Math.max(22, Math.min(pxPerMm * 10, h / 11.5));
    return { padLeft, padRight, usableW, totalSec, pxPerSec, pxPerMm, pxPerMv };
  }
  const padLeft = 36;
  const padRight = 16;
  const usableW = Math.max(200, w - padLeft - padRight);
  const totalSec = 5.0;
  const pxPerSec = usableW / totalSec;
  const pxPerMm = pxPerSec / 25;
  // Generous vertical headroom (h / 8.2) ensures tall R/T and deep S waves never touch adjacent leads
  const pxPerMv = Math.max(28, Math.min(pxPerMm * 10, h / 8.2));
  return { padLeft, padRight, usableW, totalSec, pxPerSec, pxPerMm, pxPerMv };
}

export const EcgCanvas: React.FC<EcgCanvasProps> = ({
  pattern,
  comparePattern = null,
  theme,
  layout,
  showClues,
  caliperActive,
  paused = false,
  onCaliperChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const cacheKeyRef = useRef<string>('');
  const drawNowRef = useRef<() => void>(() => {});

  const propsRef = useRef({
    pattern,
    comparePattern,
    theme,
    layout,
    showClues,
    caliperActive,
    paused,
    onCaliperChange,
  });
  propsRef.current = { pattern, comparePattern, theme, layout, showClues, caliperActive, paused, onCaliperChange };

  const sizeRef = useRef({ width: 900, height: 460, dpr: 1 });
  const caliperRef = useRef<CaliperDrag>({ active: false, x1: 0, y1: 0, x2: 0, y2: 0 });
  const hasCaliperRef = useRef(false);
  const sweepPosRef = useRef(0.68);
  const lastMetricsKeyRef = useRef('');

  // Store cached sweep-head Y sample lookup per row for instant <0.2ms monitor sweeps
  const rowBaselinesRef = useRef<number[]>([]);

  useEffect(() => {
    hasCaliperRef.current = false;
    caliperRef.current.active = false;
    lastMetricsKeyRef.current = '';
    onCaliperChange?.(null);
  }, [pattern.id, layout, onCaliperChange]);

  // Trigger immediate redraw whenever reactive display props change
  useEffect(() => {
    drawNowRef.current();
  }, [pattern, comparePattern, theme, layout, showClues, caliperActive, paused]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const drawGrid = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      pxPerMm: number,
      displayTheme: EcgDisplayTheme
    ) => {
      const isPaper = displayTheme === 'paper';
      ctx.fillStyle = isPaper ? '#FFF7F5' : '#081015';
      ctx.fillRect(0, 0, w, h);

      const stepMinor = Math.max(3.5, pxPerMm);
      const stepMajor = stepMinor * 5;

      ctx.beginPath();
      ctx.strokeStyle = isPaper ? 'rgba(235, 148, 143, 0.34)' : 'rgba(22, 78, 72, 0.36)';
      ctx.lineWidth = 0.65;
      for (let x = 0; x <= w; x += stepMinor) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += stepMinor) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = isPaper ? 'rgba(217, 102, 98, 0.56)' : 'rgba(34, 128, 112, 0.50)';
      ctx.lineWidth = 1.0;
      for (let x = 0; x <= w; x += stepMajor) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += stepMajor) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    };

    const drawCalibrationPulse = (
      ctx: CanvasRenderingContext2D,
      x: number,
      baselineY: number,
      pxPerMv: number,
      pxPerMm: number,
      color: string
    ) => {
      const pulseW = Math.max(8, pxPerMm * 5);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.moveTo(x, baselineY);
      ctx.lineTo(x + 3, baselineY);
      ctx.lineTo(x + 3, baselineY - pxPerMv);
      ctx.lineTo(x + 3 + pulseW, baselineY - pxPerMv);
      ctx.lineTo(x + 3 + pulseW, baselineY);
      ctx.lineTo(x + 6 + pulseW, baselineY);
      ctx.stroke();
    };

    const drawVisualClueOverlay = (
      ctx: CanvasRenderingContext2D,
      p: EcgPattern,
      lead: LeadName,
      xStart: number,
      width: number,
      baselineY: number,
      tStart: number,
      tDuration: number,
      pxPerSec: number,
      pxPerMv: number,
      beats: BeatEvent[],
      indP: number[],
      isPaper: boolean,
      isPrimaryStrip: boolean
    ) => {
      const clue = p.visualClue;
      const accentAmber = isPaper ? '#B45309' : '#FBBF24';
      const accentFill = isPaper ? 'rgba(217, 119, 6, 0.14)' : 'rgba(251, 191, 36, 0.16)';
      const accentCrimson = isPaper ? '#DC2626' : '#F87171';
      const accentCyan = isPaper ? '#0369A1' : '#38BDF8';

      const timeToX = (t: number) => xStart + (t - tStart) * pxPerSec;

      const drawTag = (tx: number, ty: number, text: string, color: string) => {
        ctx.save();
        ctx.font = "600 11px 'IBM Plex Mono', monospace";
        const tw = ctx.measureText(text).width;
        const bx = Math.max(xStart + 4, Math.min(xStart + width - tw - 12, tx - tw / 2 - 4));
        const by = Math.max(6, Math.min(sizeRef.current.height - 24, ty - 11));
        ctx.fillStyle = isPaper ? 'rgba(255, 251, 235, 0.94)' : 'rgba(11, 17, 23, 0.92)';
        ctx.fillRect(bx, by, tw + 8, 16);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw + 8, 16);
        ctx.fillStyle = color;
        ctx.fillText(text, bx + 4, by + 11.5);
        ctx.restore();
      };

      const visBeats = beats.filter((b) => b.rTime > tStart + 0.15 && b.rTime < tStart + tDuration - 0.15);
      if (!isPrimaryStrip) return;

      const kind = clue.kind;

      if (kind === 'wenckebach_ladder' && visBeats.length >= 4) {
        for (let i = 0; i < Math.min(5, visBeats.length); i++) {
          const b = visBeats[i];
          if (b.pTime === null) continue;
          const xP = timeToX(b.pTime);
          const xR = timeToX(b.rTime);
          const yBracket = baselineY - pxPerMv * 1.15;
          if (b.droppedQrs) {
            ctx.strokeStyle = accentCrimson;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(xP, baselineY - pxPerMv * 0.2, 8, 0, Math.PI * 2);
            ctx.stroke();
            drawTag(xP + 16, yBracket - 2, 'DROP!', accentCrimson);
          } else {
            ctx.strokeStyle = accentAmber;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(xP, yBracket + 5);
            ctx.lineTo(xP, yBracket);
            ctx.lineTo(xR, yBracket);
            ctx.lineTo(xR, yBracket + 5);
            ctx.stroke();
            drawTag((xP + xR) / 2, yBracket - 6, `${Math.round(b.prSec * 1000)}ms`, accentAmber);
          }
        }
        return;
      }

      if (kind === 'irregular_rr_brackets' && visBeats.length >= 4) {
        for (let i = 0; i < Math.min(3, visBeats.length - 1); i++) {
          const x1 = timeToX(visBeats[i].rTime);
          const x2 = timeToX(visBeats[i + 1].rTime);
          const ms = Math.round((visBeats[i + 1].rTime - visBeats[i].rTime) * 1000);
          const yB = baselineY - pxPerMv * 1.25;
          ctx.strokeStyle = i % 2 === 0 ? accentAmber : accentCyan;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x1, yB + 6);
          ctx.lineTo(x1, yB);
          ctx.lineTo(x2, yB);
          ctx.lineTo(x2, yB + 6);
          ctx.stroke();
          drawTag((x1 + x2) / 2, yB - 6, `${ms}ms`, i % 2 === 0 ? accentAmber : accentCyan);
        }
        return;
      }

      if (kind === 'complete_block_march') {
        const visP = indP.filter((pt) => pt > tStart + 0.08 && pt < tStart + tDuration - 0.08);
        ctx.strokeStyle = accentCyan;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < visP.length; i++) {
          const xp = timeToX(visP[i]);
          ctx.beginPath();
          ctx.moveTo(xp, baselineY - pxPerMv * 1.1);
          ctx.lineTo(xp, baselineY - pxPerMv * 0.65);
          ctx.stroke();
          if (i < 3) drawTag(xp, baselineY - pxPerMv * 1.22, 'P', accentCyan);
        }
        ctx.strokeStyle = accentAmber;
        for (let i = 0; i < Math.min(3, visBeats.length); i++) {
          const xr = timeToX(visBeats[i].rTime);
          ctx.beginPath();
          ctx.moveTo(xr, baselineY + pxPerMv * 0.72);
          ctx.lineTo(xr, baselineY + pxPerMv * 1.15);
          ctx.stroke();
          drawTag(xr, baselineY + pxPerMv * 1.38, 'Escape R', accentAmber);
        }
        return;
      }

      if (kind === 'torsades_envelope') {
        ctx.save();
        ctx.strokeStyle = accentAmber;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          for (let px = 0; px <= width; px += 6) {
            const t = tStart + px / pxPerSec;
            const env = Math.abs(Math.sin(2 * Math.PI * 0.36 * t)) * 1.15 + 0.14;
            const y = baselineY + sign * env * pxPerMv;
            if (px === 0) ctx.moveTo(xStart + px, y);
            else ctx.lineTo(xStart + px, y);
          }
          ctx.stroke();
        }
        ctx.restore();
        drawTag(xStart + width * 0.32, baselineY - pxPerMv * 1.32, 'Twisting Ribbon Axis', accentAmber);
        return;
      }

      if (kind === 'sawtooth_baseline') {
        ctx.save();
        ctx.strokeStyle = accentAmber;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        const yTop = baselineY + pxPerMv * 0.38;
        ctx.beginPath();
        ctx.moveTo(xStart + 10, yTop);
        ctx.lineTo(xStart + Math.min(width - 10, 260), yTop);
        ctx.stroke();
        ctx.restore();
        drawTag(xStart + Math.min(width * 0.38, 175), baselineY - pxPerMv * 1.15, '300/min Sawtooth → 150 bpm', accentAmber);
        return;
      }

      if (kind === 'wide_qrs_av_dissoc') {
        const cap = visBeats.find((b) => b.isCaptureBeat);
        if (cap) {
          const xc = timeToX(cap.rTime);
          ctx.fillStyle = accentFill;
          ctx.fillRect(xc - 18, baselineY - pxPerMv * 1.3, 36, pxPerMv * 2.1);
          ctx.strokeStyle = accentCrimson;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(xc - 18, baselineY - pxPerMv * 1.3, 36, pxPerMv * 2.1);
          drawTag(xc, baselineY - pxPerMv * 1.38, 'Capture Beat!', accentCrimson);
        }
        if (visBeats.length >= 2) {
          const xb = timeToX(visBeats[1].rTime);
          drawTag(xb, baselineY - pxPerMv * 1.25, 'Wide QRS 175ms', accentAmber);
        }
        return;
      }

      const targetBeat = visBeats[Math.min(1, visBeats.length - 1)];
      if (!targetBeat) return;
      const rx = timeToX(targetBeat.rTime);

      if (kind === 'st_elevation_arc' || kind === 'reciprocal_mirror') {
        const isRecipLead = clue.reciprocalLeads?.includes(lead);
        const stStart = timeToX(targetBeat.rTime + 0.03);
        const stEnd = timeToX(targetBeat.rTime + 0.22);
        ctx.save();
        ctx.strokeStyle = isRecipLead ? accentCyan : accentAmber;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(stStart - 16, baselineY);
        ctx.lineTo(stEnd + 16, baselineY);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = isRecipLead ? 'rgba(56, 189, 248, 0.20)' : accentFill;
        ctx.fillRect(
          stStart,
          isRecipLead ? baselineY : baselineY - pxPerMv * 0.52,
          Math.max(18, stEnd - stStart),
          pxPerMv * (isRecipLead ? 0.34 : 0.52)
        );
        drawTag(
          (stStart + stEnd) / 2,
          baselineY - pxPerMv * (isRecipLead ? 0.72 : 1.05),
          isRecipLead ? 'Reciprocal ST ↓' : 'Convex STE ↑',
          isRecipLead ? accentCyan : accentAmber
        );
      } else if (kind === 'biphasic_t_flag') {
        const xPos = timeToX(targetBeat.rTime + 0.14);
        const xNeg = timeToX(targetBeat.rTime + 0.25);
        ctx.fillStyle = accentFill;
        ctx.fillRect(xPos - 10, baselineY - pxPerMv * 0.45, Math.max(24, xNeg - xPos + 20), pxPerMv * 1.05);
        ctx.strokeStyle = accentAmber;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(xPos - 10, baselineY - pxPerMv * 0.45, Math.max(24, xNeg - xPos + 20), pxPerMv * 1.05);
        drawTag((xPos + xNeg) / 2, baselineY - pxPerMv * 0.85, 'Biphasic (+ then −) T', accentAmber);
      } else if (kind === 'dewinter_ramp') {
        if (lead === 'aVR') {
          const xSt = timeToX(targetBeat.rTime + 0.10);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
          ctx.fillRect(xSt - 14, baselineY - pxPerMv * 0.22, 28, pxPerMv * 0.22);
          drawTag(xSt, baselineY - pxPerMv * 0.55, 'aVR STE (+1mm)', accentCyan);
        } else {
          const xDip = timeToX(targetBeat.rTime + 0.055);
          const xPeak = timeToX(targetBeat.rTime + 0.195);
          ctx.strokeStyle = accentAmber;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(xDip, baselineY + pxPerMv * 0.30);
          ctx.lineTo(xPeak, baselineY - pxPerMv * 0.84);
          ctx.stroke();
          drawTag(xPeak, baselineY - pxPerMv * 1.02, 'J-Dip → Rocket T', accentAmber);
        }
      } else if (kind === 'pr_depression_smile') {
        const xPr = timeToX(targetBeat.rTime - 0.065);
        const xSt = timeToX(targetBeat.rTime + 0.12);
        ctx.fillStyle = accentFill;
        ctx.fillRect(xPr - 12, baselineY - pxPerMv * 0.4, Math.max(38, xSt - xPr + 24), pxPerMv * 0.65);
        drawTag(xSt, baselineY - pxPerMv * 0.92, lead === 'aVR' ? 'aVR: PR ↑ / ST ↓' : 'PR ↓ + Concave ST ↑', accentAmber);
      } else if (kind === 'retrograde_p_notch') {
        const xNotch = timeToX(targetBeat.rTime + 0.048);
        ctx.strokeStyle = accentAmber;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(xNotch, baselineY - (lead === 'V1' ? pxPerMv * 0.25 : -pxPerMv * 0.2), 9, 0, Math.PI * 2);
        ctx.stroke();
        drawTag(xNotch + 10, baselineY - pxPerMv * 0.95, lead === 'V1' ? "Pseudo-R' Notch" : 'Pseudo-S Notch', accentAmber);
      } else if (kind === 'william_morphology') {
        const x1 = timeToX(targetBeat.rTime - 0.055);
        const x2 = timeToX(targetBeat.rTime + 0.085);
        ctx.fillStyle = accentFill;
        ctx.fillRect(x1, baselineY - pxPerMv * 1.15, Math.max(24, x2 - x1), pxPerMv * 2.3);
        drawTag(rx, baselineY - pxPerMv * 1.28, lead === 'V1' ? '"W" Wide S (155ms)' : '"M" Notched R (155ms)', accentAmber);
      } else if (kind === 'delta_ramp') {
        const xD1 = timeToX(targetBeat.rTime - 0.062);
        const xD2 = timeToX(targetBeat.rTime - 0.004);
        ctx.fillStyle = accentFill;
        ctx.beginPath();
        ctx.moveTo(xD1, baselineY);
        ctx.lineTo(xD2, baselineY);
        ctx.lineTo(xD2, baselineY - pxPerMv * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accentAmber;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawTag(xD1, baselineY - pxPerMv * 1.1, 'Short PR + Delta Ramp', accentAmber);
      } else if (kind === 'peaked_t_tent') {
        const xT = timeToX(targetBeat.rTime + 0.235);
        ctx.fillStyle = accentFill;
        ctx.beginPath();
        ctx.moveTo(xT - 14, baselineY);
        ctx.lineTo(xT, baselineY - pxPerMv * 1.18);
        ctx.lineTo(xT + 14, baselineY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accentAmber;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawTag(xT, baselineY - pxPerMv * 1.32, 'Pinched Tented T', accentAmber);
      } else if (kind === 'brugada_coved') {
        const xJ = timeToX(targetBeat.rTime + 0.03);
        const xT = timeToX(targetBeat.rTime + 0.215);
        ctx.strokeStyle = accentCrimson;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(xJ, baselineY - pxPerMv * 0.45);
        ctx.quadraticCurveTo((xJ + xT) / 2, baselineY - pxPerMv * 0.15, xT, baselineY + pxPerMv * 0.44);
        ctx.stroke();
        drawTag((xJ + xT) / 2, baselineY - pxPerMv * 0.98, 'Coved ≥2mm → Inv T', accentCrimson);
      } else if (kind === 'tca_avr_terminal_r') {
        if (lead === 'aVR') {
          const xStart = timeToX(targetBeat.rTime + 0.018);
          const xPeak = timeToX(targetBeat.rTime + 0.056);
          const xEnd = timeToX(targetBeat.rTime + 0.105);
          ctx.fillStyle = isPaper ? 'rgba(220, 38, 38, 0.15)' : 'rgba(251, 113, 133, 0.18)';
          ctx.beginPath();
          ctx.moveTo(xStart, baselineY);
          ctx.lineTo(xPeak, baselineY - pxPerMv * 0.50);
          ctx.lineTo(xEnd, baselineY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = accentCrimson;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Baseline tick to visually anchor the >=3mm terminal R' height
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(xStart - 12, baselineY);
          ctx.lineTo(xEnd + 12, baselineY);
          ctx.stroke();
          ctx.setLineDash([]);
          drawTag(xPeak + 14, baselineY - pxPerMv * 0.92, "aVR R' ≥3mm (R/S >0.7)", accentCrimson);
        } else if (lead === 'I') {
          const xStart = timeToX(targetBeat.rTime + 0.018);
          const xNadir = timeToX(targetBeat.rTime + 0.056);
          const xEnd = timeToX(targetBeat.rTime + 0.105);
          ctx.fillStyle = isPaper ? 'rgba(3, 105, 161, 0.14)' : 'rgba(56, 189, 248, 0.16)';
          ctx.beginPath();
          ctx.moveTo(xStart, baselineY);
          ctx.lineTo(xNadir, baselineY + pxPerMv * 0.60);
          ctx.lineTo(xEnd, baselineY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = accentCyan;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          drawTag(xNadir + 12, baselineY - pxPerMv * 0.85, 'Deep Slurred S (RAD)', accentCyan);
        } else {
          const x1 = timeToX(targetBeat.rTime - 0.036);
          const x2 = timeToX(targetBeat.rTime + 0.105);
          ctx.fillStyle = accentFill;
          ctx.fillRect(x1, baselineY - pxPerMv * 0.62, Math.max(22, x2 - x1), pxPerMv * 1.05);
          drawTag((x1 + x2) / 2, baselineY - pxPerMv * 0.92, 'Wide QRS (145ms)', accentAmber);
        }
      }
    };

    /** Builds the cached high-resolution ECG buffer once whenever pattern/compare/theme/layout/clues/size changes */
    const ensureOffscreenCache = () => {
      const {
        pattern: curPattern,
        comparePattern: curCompare,
        theme: curTheme,
        layout: curLayout,
        showClues: curClues,
      } = propsRef.current;
      const { width: w, height: h, dpr } = sizeRef.current;
      const effectiveLayout: EcgViewLayout = curCompare ? 'focus' : curLayout;
      const key = `${curPattern.id}|${curCompare?.id ?? ''}|${curTheme}|${effectiveLayout}|${curClues ? 1 : 0}|${w}x${h}@${dpr}`;
      if (cacheKeyRef.current === key && offscreenRef.current) {
        return;
      }

      if (!offscreenRef.current) {
        offscreenRef.current = document.createElement('canvas');
      }
      const off = offscreenRef.current;
      off.width = Math.floor(w * dpr);
      off.height = Math.floor(h * dpr);

      const ctx = off.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const scale = getScaleParams(w, h, effectiveLayout);
      const isPaper = curTheme === 'paper';
      drawGrid(ctx, w, h, scale.pxPerMm, curTheme);

      const traceColor = isPaper ? '#111827' : '#22E584';
      const labelColor = isPaper ? '#1F2937' : '#A7F3D0';
      const subLabelColor = isPaper ? '#6B7280' : '#64748B';

      const drawTraceSegmentForPattern = (
        p: EcgPattern,
        pBeats: BeatEvent[],
        pIndP: number[],
        lead: LeadName,
        x0: number,
        segW: number,
        baselineY: number,
        tOffset: number,
        tSpan: number,
        isHighlighted: boolean,
        isReciprocal: boolean,
        customTitle?: string,
        customTraceColor?: string
      ) => {
        if (curClues && (isHighlighted || isReciprocal)) {
          ctx.fillStyle = isReciprocal
            ? isPaper
              ? 'rgba(3, 105, 161, 0.07)'
              : 'rgba(56, 189, 248, 0.08)'
            : isPaper
              ? 'rgba(217, 119, 6, 0.08)'
              : 'rgba(251, 191, 36, 0.09)';
          ctx.fillRect(x0 + 1, baselineY - scale.pxPerMv * 1.35, segW - 2, scale.pxPerMv * 2.45);
          ctx.strokeStyle = isReciprocal
            ? isPaper
              ? 'rgba(3, 105, 161, 0.35)'
              : 'rgba(56, 189, 248, 0.35)'
            : isPaper
              ? 'rgba(217, 119, 6, 0.42)'
              : 'rgba(251, 191, 36, 0.42)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x0 + 1, baselineY - scale.pxPerMv * 1.35, segW - 2, scale.pxPerMv * 2.45);
        }

        if (customTitle) {
          // Dedicated channel header sits cleanly above the waveform & clue zone
          ctx.font = "700 11.5px 'IBM Plex Mono', monospace";
          const leadW = ctx.measureText(customTitle).width;
          const labelX = x0 + 6;
          const labelY = Math.max(17, baselineY - scale.pxPerMv * 2.15);
          ctx.fillStyle = isPaper ? 'rgba(255, 247, 245, 0.94)' : 'rgba(8, 16, 21, 0.94)';
          ctx.fillRect(labelX - 4, labelY - 11, leadW + 8, 15);
          ctx.fillStyle = customTraceColor
            ? customTraceColor
            : isPaper
              ? '#B45309'
              : '#FBBF24';
          ctx.fillText(customTitle, labelX, labelY);
        } else {
          ctx.font = "700 12px 'IBM Plex Mono', monospace";
          const leadW = ctx.measureText(lead).width;
          const labelX = x0 + 8;
          const labelY = Math.max(16, baselineY - scale.pxPerMv * 0.92);
          ctx.fillStyle = isPaper ? 'rgba(255, 247, 245, 0.88)' : 'rgba(8, 16, 21, 0.88)';
          ctx.fillRect(labelX - 3, labelY - 11, leadW + 6, 15);
          ctx.fillStyle = customTraceColor
            ? customTraceColor
            : isHighlighted && curClues
              ? isPaper
                ? '#B45309'
                : '#FBBF24'
              : labelColor;
          ctx.fillText(lead, labelX, labelY);
        }

        if (curClues && (isHighlighted || isReciprocal) && !customTitle) {
          const badgeText = isReciprocal ? 'RECIP' : 'KEY';
          ctx.font = "600 9.5px 'IBM Plex Mono', monospace";
          const bw = ctx.measureText(badgeText).width;
          const bx = x0 + segW - bw - 8;
          const by = Math.max(15, baselineY - scale.pxPerMv * 0.95);
          ctx.fillStyle = isPaper ? 'rgba(255, 247, 245, 0.88)' : 'rgba(8, 16, 21, 0.88)';
          ctx.fillRect(bx - 2, by - 9, bw + 4, 12);
          ctx.fillStyle = isReciprocal ? (isPaper ? '#0369A1' : '#38BDF8') : isPaper ? '#B45309' : '#FBBF24';
          ctx.fillText(badgeText, bx, by);
        }

        ctx.beginPath();
        ctx.strokeStyle = customTraceColor ?? traceColor;
        ctx.lineWidth = isPaper ? 1.55 : 1.85;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const samples = Math.max(50, Math.floor(segW * 1.1));
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const x = x0 + frac * segW;
          const t = tOffset + frac * tSpan;
          const mv = sampleEcgLead(p.id, lead, t, pBeats, pIndP);
          const y = baselineY - mv * scale.pxPerMv;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      const beats = getPatternBeatEvents(curPattern.id, 12.0);
      const indP = getIndependentPTimes(curPattern.id, 12.0);
      const targetLeads = curPattern.visualClue.targetLeads;
      const recipLeads = curPattern.visualClue.reciprocalLeads ?? [];
      const baselines: number[] = [];

      if (curCompare) {
        // Side-by-side (stacked 2-channel) Differential Mimic Comparator at identical 2x scale
        const compBeats = getPatternBeatEvents(curCompare.id, 12.0);
        const compIndP = getIndependentPTimes(curCompare.id, 12.0);
        const rowH = (h - 22) / 2;

        // Channel 1: Active Pattern primary lead (shifted down to give clean header clearance)
        const y1 = 10 + rowH * 0.62;
        const lead1 = curPattern.focusLeads[0] ?? curPattern.rhythmLead;
        baselines.push(y1);
        drawCalibrationPulse(ctx, 5, y1, scale.pxPerMv, scale.pxPerMm, traceColor);
        drawTraceSegmentForPattern(
          curPattern,
          beats,
          indP,
          lead1,
          scale.padLeft,
          scale.usableW,
          y1,
          0,
          5.0,
          true,
          false,
          `${curPattern.shortName.toUpperCase()} · LEAD ${lead1}`
        );
        if (curClues) {
          drawVisualClueOverlay(
            ctx,
            curPattern,
            lead1,
            scale.padLeft,
            scale.usableW,
            y1,
            0,
            5.0,
            scale.pxPerSec,
            scale.pxPerMv,
            beats,
            indP,
            isPaper,
            true
          );
        }

        // Crisp horizontal comparison divider
        ctx.strokeStyle = isPaper ? 'rgba(15, 23, 42, 0.25)' : 'rgba(148, 163, 184, 0.30)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 6 + rowH);
        ctx.lineTo(w, 6 + rowH);
        ctx.stroke();

        // Channel 2: Differential Mimic primary lead (shared lead when clinically relevant, else mimic's primary lead)
        const y2 = 10 + rowH * 1.62;
        const lead2 = curCompare.focusLeads.includes(lead1) ? lead1 : curCompare.focusLeads[0] ?? curCompare.rhythmLead;
        const mimicColor = isPaper ? '#0369A1' : '#38BDF8';
        baselines.push(y2);
        drawCalibrationPulse(ctx, 5, y2, scale.pxPerMv, scale.pxPerMm, mimicColor);
        drawTraceSegmentForPattern(
          curCompare,
          compBeats,
          compIndP,
          lead2,
          scale.padLeft,
          scale.usableW,
          y2,
          0,
          5.0,
          false,
          true,
          `MIMIC: ${curCompare.shortName.toUpperCase()} · LEAD ${lead2}`,
          mimicColor
        );
        if (curClues) {
          drawVisualClueOverlay(
            ctx,
            curCompare,
            lead2,
            scale.padLeft,
            scale.usableW,
            y2,
            0,
            5.0,
            scale.pxPerSec,
            scale.pxPerMv,
            compBeats,
            compIndP,
            isPaper,
            true
          );
        }

        ctx.font = "600 10px 'IBM Plex Mono', monospace";
        ctx.fillStyle = subLabelColor;
        ctx.fillText('DIFFERENTIAL MIMIC COMPARISON · IDENTICAL 25 mm/s · 10 mm/mV (2× SCALE)', scale.padLeft, h - 7);
      } else if (effectiveLayout === '12lead') {
        const colW = scale.usableW / 4;
        const rowH = (h - 24) / 4;

        for (let r = 0; r < 3; r++) {
          const baselineY = 14 + rowH * (r + 0.56);
          baselines.push(baselineY);
          drawCalibrationPulse(ctx, 4, baselineY, scale.pxPerMv, scale.pxPerMm, traceColor);

          for (let c = 0; c < 4; c++) {
            const lead = ROW_LEADS[r][c];
            const x0 = scale.padLeft + c * colW;
            drawTraceSegmentForPattern(
              curPattern,
              beats,
              indP,
              lead,
              x0,
              colW,
              baselineY,
              c * 2.5,
              2.5,
              targetLeads.includes(lead),
              recipLeads.includes(lead)
            );
            if (c > 0) {
              ctx.strokeStyle = isPaper ? 'rgba(17,24,39,0.22)' : 'rgba(148,163,184,0.22)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(x0, baselineY - 12);
              ctx.lineTo(x0, baselineY + 12);
              ctx.stroke();
            }
          }
        }

        const rhythmY = 14 + rowH * 3.56;
        baselines.push(rhythmY);
        drawCalibrationPulse(ctx, 4, rhythmY, scale.pxPerMv, scale.pxPerMm, traceColor);
        const rLead = curPattern.rhythmLead;
        drawTraceSegmentForPattern(
          curPattern,
          beats,
          indP,
          rLead,
          scale.padLeft,
          scale.usableW,
          rhythmY,
          0,
          10.0,
          false,
          false
        );

        if (curClues) {
          drawVisualClueOverlay(
            ctx,
            curPattern,
            rLead,
            scale.padLeft,
            scale.usableW,
            rhythmY,
            0,
            10.0,
            scale.pxPerSec,
            scale.pxPerMv,
            beats,
            indP,
            isPaper,
            true
          );
        }

        ctx.font = "600 10px 'IBM Plex Mono', monospace";
        ctx.fillStyle = subLabelColor;
        const leftStamp = `RHYTHM: LEAD ${rLead}`;
        ctx.fillText(leftStamp, scale.padLeft + 4, h - 6);

        const rightStamp = w < 480 ? '25 mm/s · 10 mm/mV' : '25 mm/s · 10 mm/mV · 0.05–150 Hz';
        const rw = ctx.measureText(rightStamp).width;
        ctx.fillText(rightStamp, Math.max(scale.padLeft + 115, w - rw - 10), h - 6);
      } else {
        const leads = curPattern.focusLeads.slice(0, 3);
        const rowH = (h - 24) / leads.length;

        leads.forEach((lead, idx) => {
          const baselineY = 14 + rowH * (idx + 0.56);
          baselines.push(baselineY);
          drawCalibrationPulse(ctx, 5, baselineY, scale.pxPerMv, scale.pxPerMm, traceColor);
          const isTarget = targetLeads.includes(lead);
          const isRecip = recipLeads.includes(lead);

          drawTraceSegmentForPattern(
            curPattern,
            beats,
            indP,
            lead,
            scale.padLeft,
            scale.usableW,
            baselineY,
            0,
            5.0,
            isTarget,
            isRecip
          );

          if (curClues) {
            drawVisualClueOverlay(
              ctx,
              curPattern,
              lead,
              scale.padLeft,
              scale.usableW,
              baselineY,
              0,
              5.0,
              scale.pxPerSec,
              scale.pxPerMv,
              beats,
              indP,
              isPaper,
              idx === 0 || isRecip
            );
          }
        });

        ctx.font = "600 10px 'IBM Plex Mono', monospace";
        ctx.fillStyle = subLabelColor;
        const focusStamp = w < 480 ? 'FOCUS 2× · 25 mm/s · 10 mm/mV' : 'FOCUS MAGNIFIED VIEW · 25 mm/s · 10 mm/mV (2× SCALE)';
        ctx.fillText(focusStamp, scale.padLeft, h - 7);
      }

      ctx.restore();
      rowBaselinesRef.current = baselines;
      cacheKeyRef.current = key;
    };

    const drawCaliper = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      pxPerSec: number,
      pxPerMv: number,
      isPaper: boolean
    ) => {
      if (!hasCaliperRef.current) return;
      const c = caliperRef.current;
      const color = isPaper ? '#B45309' : '#F59E0B';
      const fillBg = isPaper ? 'rgba(255, 251, 235, 0.96)' : 'rgba(13, 21, 28, 0.94)';

      const minX = Math.min(c.x1, c.x2);
      const maxX = Math.max(c.x1, c.x2);
      ctx.fillStyle = isPaper ? 'rgba(217, 119, 6, 0.08)' : 'rgba(245, 158, 11, 0.09)';
      ctx.fillRect(minX, 0, maxX - minX, h);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(c.x1, 0);
      ctx.lineTo(c.x1, h);
      ctx.moveTo(c.x2, 0);
      ctx.lineTo(c.x2, h);
      ctx.stroke();

      const midY = (c.y1 + c.y2) / 2;
      ctx.beginPath();
      ctx.moveTo(c.x1, midY);
      ctx.lineTo(c.x2, midY);
      ctx.stroke();

      for (const [hx, hy] of [
        [c.x1, c.y1],
        [c.x2, c.y2],
      ]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(hx, hy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const metrics = computeCaliperMetrics(c.x1, c.x2, c.y1, c.y2, pxPerSec, pxPerMv);
      const key = `${metrics.deltaMs}|${metrics.deltaMv}`;
      if (key !== lastMetricsKeyRef.current) {
        lastMetricsKeyRef.current = key;
        propsRef.current.onCaliperChange?.(metrics);
      }

      const rateLabel = metrics.rateBpm ? ` · ${metrics.rateBpm} bpm` : '';
      const line1 = `${metrics.deltaMs} ms (${metrics.largeBoxes.toFixed(2)} lg)${rateLabel}`;
      const line2 = `ΔV ${metrics.deltaMv.toFixed(2)} mV (${(metrics.deltaMv * 10).toFixed(1)} mm)`;
      ctx.font = "600 11.5px 'IBM Plex Mono', monospace";
      const boxW = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 18;
      const boxH = 40;
      const bx = Math.max(10, Math.min(w - boxW - 10, (minX + maxX) / 2 - boxW / 2));
      const by = Math.max(10, midY - boxH - 14);

      ctx.fillStyle = fillBg;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = isPaper ? '#78350F' : '#FDE68A';
      ctx.fillText(line1, bx + 9, by + 16);
      ctx.fillStyle = isPaper ? '#92400E' : '#94A3B8';
      ctx.fillText(line2, bx + 9, by + 32);
    };

    const compositeToScreen = () => {
      ensureOffscreenCache();
      const off = offscreenRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx || !off) return;

      const { width: w, height: h, dpr } = sizeRef.current;
      const { theme: curTheme, layout: curLayout } = propsRef.current;
      const scale = getScaleParams(w, h, curLayout);

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(off, 0, 0);
      ctx.scale(dpr, dpr);

      // Subtle lightweight sweeping phosphor cursor in Monitor mode (~0.15ms per frame)
      if (curTheme === 'monitor') {
        const sweepX = scale.padLeft + sweepPosRef.current * scale.usableW;
        const grad = ctx.createLinearGradient(sweepX, 0, sweepX + 18, 0);
        grad.addColorStop(0, 'rgba(34, 229, 132, 0.22)');
        grad.addColorStop(0.25, 'rgba(8, 16, 21, 0.88)');
        grad.addColorStop(1, 'rgba(8, 16, 21, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sweepX, 0, 18, h - 18);

        ctx.fillStyle = 'rgba(167, 243, 208, 0.85)';
        ctx.fillRect(sweepX, 4, 1.5, h - 22);
      }

      drawCaliper(ctx, w, h, scale.pxPerSec, scale.pxPerMv, curTheme === 'paper');
      ctx.restore();
    };

    drawNowRef.current = compositeToScreen;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      cacheKeyRef.current = '';
      compositeToScreen();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    // Lightweight 30fps sweep interval ONLY while in Monitor mode (zero idle CPU in Paper mode!)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastTs = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTs) / 1000, 0), 0.05);
      lastTs = now;
      if (propsRef.current.theme === 'monitor' && !propsRef.current.paused && !reducedMotion) {
        sweepPosRef.current = (sweepPosRef.current + dt * 0.14) % 1.0;
        compositeToScreen();
      }
    }, 33);

    return () => {
      window.clearInterval(intervalId);
      ro.disconnect();
    };
  }, []);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, clientY - rect.top)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!caliperActive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    caliperRef.current = { active: true, x1: x, y1: y, x2: x + 2, y2: y };
    hasCaliperRef.current = true;
    telemetryAudio.playClick();
    drawNowRef.current();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!caliperActive || !caliperRef.current.active) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    caliperRef.current.x2 = x;
    caliperRef.current.y2 = y;
    drawNowRef.current();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!caliperRef.current.active) return;
    caliperRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }
    drawNowRef.current();
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[300px] overflow-hidden rounded-lg border border-slate-800 bg-[#081015] select-none"
      data-testid="ecg-canvas-container"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`block w-full h-full ${caliperActive ? 'cursor-crosshair' : 'cursor-default'}`}
        aria-label={`Interactive ${layout === '12lead' ? '12-lead' : 'focused'} electrocardiogram display`}
      />
      {caliperActive && (
        <div className="pointer-events-none absolute top-2.5 right-3 px-2.5 py-1 rounded bg-[#0D151C]/90 border border-amber-500/50 text-[11px] font-mono text-amber-300">
          Drag across waveform to measure ms / BPM / mV
        </div>
      )}
    </div>
  );
};
