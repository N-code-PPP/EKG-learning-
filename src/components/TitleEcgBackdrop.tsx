import React, { useEffect, useRef } from 'react';
import { getIndependentPTimes, getPatternBeatEvents, sampleEcgLead } from '../game/ecgMath';
import type { LeadName, PatternId } from '../game/types';

const SHOWCASE_CHANNELS: { patternId: PatternId; lead: LeadName; label: string; color: string }[] = [
  { patternId: 'anterior_stemi', lead: 'V2', label: 'V2 · Anterior STEMI', color: '#22E584' },
  { patternId: 'aflutter_2_1', lead: 'II', label: 'II · Atrial Flutter 2:1', color: '#38BDF8' },
  { patternId: 'wellens_type_a', lead: 'V3', label: 'V3 · Wellens Type A', color: '#F59E0B' },
  { patternId: 'mobitz_1', lead: 'II', label: 'II · Mobitz I Wenckebach', color: '#22E584' },
];

/**
 * Full-viewport live sweeping telemetry centerpiece for the Title Screen.
 * Pre-renders the high-precision waveforms into an offscreen buffer on resize so each
 * animated sweep frame takes <0.3ms with zero main-thread starvation.
 */
export const TitleEcgBackdrop: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const precomputed = SHOWCASE_CHANNELS.map((ch) => ({
      ...ch,
      beats: getPatternBeatEvents(ch.patternId, 8),
      indP: getIndependentPTimes(ch.patternId, 8),
    }));

    const offscreen = document.createElement('canvas');
    let width = container.clientWidth || 1440;
    let height = container.clientHeight || 900;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stageX = 600;
    let stageW = 800;

    const rebuildStaticBuffer = () => {
      offscreen.width = Math.floor(width * dpr);
      offscreen.height = Math.floor(height * dpr);
      const ctx = offscreen.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#080E14';
      ctx.fillRect(0, 0, width, height);

      const majorStep = 36;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(34, 229, 132, 0.055)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += majorStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += majorStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      const isWide = width >= 900;
      stageX = isWide ? width * 0.42 : 16;
      stageW = Math.max(260, width - stageX - 24);
      const totalSec = 5.4;
      const pxPerMv = Math.min(54, Math.max(32, height / 15));
      const rowH = (height - 130) / precomputed.length;

      precomputed.forEach((ch, idx) => {
        const baselineY = 78 + rowH * (idx + 0.56);

        ctx.font = "500 11px 'IBM Plex Mono', monospace";
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillText(ch.label, stageX + 6, baselineY - pxPerMv * 0.95);

        ctx.beginPath();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        ctx.moveTo(stageX, baselineY);
        ctx.lineTo(stageX + stageW, baselineY);
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = ch.color;
        ctx.globalAlpha = isWide ? 0.88 : 0.34;
        ctx.lineWidth = 2.0;
        ctx.lineJoin = 'round';

        const samples = Math.floor(stageW * 0.9);
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const x = stageX + frac * stageW;
          const t = frac * totalSec;
          const mv = sampleEcgLead(ch.patternId, ch.lead, t, ch.beats, ch.indP);
          const y = baselineY - mv * pxPerMv;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      if (isWide) {
        const grad = ctx.createLinearGradient(0, 0, width * 0.52, 0);
        grad.addColorStop(0, 'rgba(8, 14, 20, 0.98)');
        grad.addColorStop(0.72, 'rgba(8, 14, 20, 0.94)');
        grad.addColorStop(1, 'rgba(8, 14, 20, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width * 0.55, height);
      } else {
        ctx.fillStyle = 'rgba(8, 14, 20, 0.78)';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();
    };

    let sweep = 0.72;
    const renderSweep = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(offscreen, 0, 0);
      ctx.scale(dpr, dpr);

      const sweepX = stageX + sweep * stageW;
      const grad = ctx.createLinearGradient(sweepX, 0, sweepX + 28, 0);
      grad.addColorStop(0, 'rgba(34, 229, 132, 0.22)');
      grad.addColorStop(0.2, 'rgba(8, 14, 20, 0.92)');
      grad.addColorStop(1, 'rgba(8, 14, 20, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sweepX, 40, 28, height - 80);

      ctx.fillStyle = 'rgba(226, 252, 239, 0.8)';
      ctx.fillRect(sweepX, 55, 1.5, height - 110);
      ctx.restore();
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(320, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      rebuildStaticBuffer();
      renderSweep();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastTs = performance.now();
    const intervalId = window.setInterval(() => {
      if (reducedMotion) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTs) / 1000, 0), 0.05);
      lastTs = now;
      sweep = (sweep + dt * 0.11) % 1.0;
      renderSweep();
    }, 33);

    return () => {
      window.clearInterval(intervalId);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 pointer-events-none" aria-hidden="true">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};
