import type { CaliperMetrics, LeadName, PatternId } from './types';

export const STANDARD_12_LEADS: LeadName[] = [
  'I', 'aVR', 'V1', 'V4',
  'II', 'aVL', 'V2', 'V5',
  'III', 'aVF', 'V3', 'V6',
];

export interface BeatEvent {
  rTime: number;
  pTime: number | null;
  prSec: number;
  droppedQrs?: boolean;
  isCaptureBeat?: boolean;
}

/** Smooth Gaussian bump centered at mu with half-width sigma */
function gauss(t: number, mu: number, sigma: number): number {
  const z = (t - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

/** Asymmetric Gaussian for realistic T-waves, ST domes, and ventricular slurs */
function asymGauss(t: number, mu: number, sigmaLeft: number, sigmaRight: number): number {
  const s = t < mu ? sigmaLeft : sigmaRight;
  const z = (t - mu) / s;
  return Math.exp(-0.5 * z * z);
}

/**
 * Deterministic irregular R-R sequence (in seconds) for Atrial Fibrillation with RVR.
 * Produces clearly varying R-R intervals (~360ms to ~680ms, avg ~128 bpm).
 */
const AFIB_RR_CYCLE = [0.41, 0.59, 0.36, 0.51, 0.66, 0.39, 0.48, 0.62, 0.37, 0.54, 0.44, 0.68];

/**
 * Computes exact atrial (P) and ventricular (R) beat timestamps over [0, durationSec]
 * so both the waveform renderer and visual clue overlays align to the exact millisecond.
 */
export function getPatternBeatEvents(patternId: PatternId, durationSec: number): BeatEvent[] {
  const events: BeatEvent[] = [];

  if (patternId === 'afib_rvr') {
    let t = 0.28;
    let idx = 0;
    while (t < durationSec + 0.8) {
      events.push({ rTime: t, pTime: null, prSec: 0 });
      t += AFIB_RR_CYCLE[idx % AFIB_RR_CYCLE.length];
      idx++;
    }
    return events;
  }

  if (patternId === 'mobitz_1') {
    // Classic 4:3 Wenckebach cycle: P-P constant at 0.72s (~83 bpm)
    // Start at 0.28s so Beat 1 PR bracket never collides with the left lead label
    const pp = 0.72;
    const prSteps = [0.16, 0.25, 0.34, 0.34];
    let pTime = 0.28;
    let step = 0;
    while (pTime < durationSec + 0.8) {
      const cyclePos = step % 4;
      const prSec = prSteps[cyclePos];
      const dropped = cyclePos === 3;
      events.push({
        pTime,
        rTime: pTime + prSec,
        prSec,
        droppedQrs: dropped,
      });
      pTime += pp;
      step++;
    }
    return events;
  }

  if (patternId === 'complete_av_block') {
    // Independent ventricular escape rhythm at ~38 bpm (RR = 1.56s)
    let t = 0.46;
    while (t < durationSec + 1.6) {
      events.push({ rTime: t, pTime: null, prSec: 0 });
      t += 1.56;
    }
    return events;
  }

  if (patternId === 'aflutter_2_1') {
    // Ventricular rate 150 bpm (RR = 0.40s), flutter waves at 300 bpm (0.20s)
    // Anchor R-peaks cleanly to the upstroke of every 2nd sawtooth wave
    let t = 0.24;
    while (t < durationSec + 0.6) {
      events.push({ rTime: t, pTime: null, prSec: 0 });
      t += 0.40;
    }
    return events;
  }

  if (patternId === 'avnrt') {
    // Fast regular SVT at 182 bpm (RR = 0.33s)
    let t = 0.22;
    while (t < durationSec + 0.5) {
      events.push({ rTime: t, pTime: null, prSec: 0 });
      t += 0.33;
    }
    return events;
  }

  if (patternId === 'mono_vt') {
    // Regular wide-complex VT at ~167 bpm (RR = 0.36s), with a narrow capture beat on beat 5
    let t = 0.24;
    let idx = 0;
    while (t < durationSec + 0.5) {
      const isCaptureBeat = idx > 0 && idx % 7 === 5;
      events.push({
        rTime: isCaptureBeat ? t - 0.03 : t,
        pTime: null,
        prSec: 0,
        isCaptureBeat,
      });
      t += 0.36;
      idx++;
    }
    return events;
  }

  if (patternId === 'torsades') {
    // Polymorphic rapid VT (~222 bpm, RR = 0.27s)
    let t = 0.18;
    while (t < durationSec + 0.4) {
      events.push({ rTime: t, pTime: null, prSec: 0 });
      t += 0.27;
    }
    return events;
  }

  // Standard sinus-driven patterns with authentic clinical rates & PR intervals
  const rateMap: Record<string, { rr: number; pr: number }> = {
    anterior_stemi: { rr: 0.68, pr: 0.16 }, // 88 bpm
    inferior_stemi: { rr: 1.03, pr: 0.18 }, // 58 bpm (vagotonic bradycardia)
    wellens_type_a: { rr: 0.86, pr: 0.16 }, // 70 bpm
    de_winter: { rr: 0.72, pr: 0.16 },      // 83 bpm
    pericarditis: { rr: 0.62, pr: 0.16 },   // 97 bpm
    lbbb: { rr: 0.80, pr: 0.17 },           // 75 bpm
    wpw: { rr: 0.76, pr: 0.105 },           // 79 bpm, short PR 105ms (<120ms)
    hyperkalemia: { rr: 0.96, pr: 0.22 },   // 62 bpm, prolonged PR
    brugada_type1: { rr: 0.84, pr: 0.16 },  // 71 bpm
    tca_toxicity: { rr: 0.49, pr: 0.165 },  // 122 bpm anticholinergic sinus tachycardia
  };

  const { rr, pr } = rateMap[patternId] ?? { rr: 0.82, pr: 0.16 };
  let rTime = 0.34;
  while (rTime < durationSec + 1.0) {
    events.push({
      rTime,
      pTime: rTime - pr,
      prSec: pr,
    });
    rTime += rr;
  }
  return events;
}

/** Independent atrial P-wave timestamps for complete AV block & VT AV-dissociation */
export function getIndependentPTimes(patternId: PatternId, durationSec: number): number[] {
  if (patternId !== 'complete_av_block' && patternId !== 'mono_vt') return [];
  const pp = patternId === 'complete_av_block' ? 0.73 : 0.77;
  const start = patternId === 'complete_av_block' ? 0.18 : 0.30;
  const times: number[] = [];
  for (let t = start; t < durationSec + 0.8; t += pp) {
    times.push(t);
  }
  return times;
}

interface LeadProfile {
  p: number;
  q: number;
  r: number;
  s: number;
  t: number;
}

/** Physiologic normal 12-lead baseline amplitudes (mV) */
const BASE_LEAD_PROFILES: Record<LeadName, LeadProfile> = {
  I: { p: 0.12, q: -0.06, r: 0.78, s: -0.10, t: 0.24 },
  II: { p: 0.17, q: -0.08, r: 1.05, s: -0.14, t: 0.32 },
  III: { p: 0.07, q: -0.05, r: 0.44, s: -0.11, t: 0.12 },
  aVR: { p: -0.14, q: 0.04, r: -0.88, s: 0.09, t: -0.26 },
  aVL: { p: 0.06, q: -0.05, r: 0.46, s: -0.08, t: 0.14 },
  aVF: { p: 0.13, q: -0.06, r: 0.76, s: -0.12, t: 0.22 },
  V1: { p: 0.06, q: 0.0, r: 0.22, s: -0.80, t: -0.08 },
  V2: { p: 0.08, q: 0.0, r: 0.44, s: -0.88, t: 0.24 },
  V3: { p: 0.09, q: -0.02, r: 0.74, s: -0.54, t: 0.32 },
  V4: { p: 0.10, q: -0.05, r: 1.05, s: -0.26, t: 0.34 },
  V5: { p: 0.10, q: -0.07, r: 1.00, s: -0.13, t: 0.28 },
  V6: { p: 0.09, q: -0.06, r: 0.86, s: -0.08, t: 0.24 },
};

/** Evaluates a single cardiac beat morphology for the given pattern & lead at relative time dt = t - rTime */
function evalSingleBeat(
  patternId: PatternId,
  lead: LeadName,
  dt: number,
  prSec: number,
  droppedQrs?: boolean,
  isCaptureBeat?: boolean
): number {
  const base = BASE_LEAD_PROFILES[lead];
  let v = 0;

  // 1. Sinus P-wave (omitted for AFib, AFlutter, AVNRT, VT, Torsades, Complete AV Block)
  const hasBeatP =
    patternId !== 'afib_rvr' &&
    patternId !== 'aflutter_2_1' &&
    patternId !== 'avnrt' &&
    patternId !== 'mono_vt' &&
    patternId !== 'torsades' &&
    patternId !== 'complete_av_block';

  if (hasBeatP) {
    let pAmp = base.p;
    let pSigma = 0.021;
    let pCenter = -prSec + 0.032;

    if (patternId === 'hyperkalemia') {
      pAmp *= 0.20; // Flattened wide atrial paralysis P-wave
      pSigma = 0.032;
    } else if (patternId === 'wpw') {
      // Crisp short PR (105ms): P ends right as the Delta ramp takes off at dt = -0.068
      pCenter = -0.102;
      pSigma = 0.017;
      pAmp = base.p * 1.05;
    } else if (patternId === 'tca_toxicity') {
      // Crisp sinus tachycardia P wave clearly visible ahead of the widened QRS
      pCenter = -0.132;
      pSigma = 0.017;
      pAmp = base.p * 1.1;
    }

    v += pAmp * gauss(dt, pCenter, pSigma);

    // Acute pericarditis PR-segment depression below TP baseline (and reciprocal PR elevation in aVR)
    if (patternId === 'pericarditis') {
      const prShift = lead === 'aVR' ? 0.10 : lead === 'V1' ? 0.03 : -0.11;
      v += prShift * gauss(dt, -0.062, 0.022);
    }
  }

  if (droppedQrs) {
    return v;
  }

  // 2. Narrow supraventricular Capture Beat inside Monomorphic VT
  if (isCaptureBeat) {
    v += base.q * gauss(dt, -0.020, 0.007);
    v += base.r * 0.92 * gauss(dt, 0.0, 0.011);
    v += base.s * gauss(dt, 0.022, 0.010);
    v += base.t * 0.85 * asymGauss(dt, 0.19, 0.036, 0.028);
    return v;
  }

  // 3. Pattern-specific QRS-ST-T morphology
  switch (patternId) {
    case 'anterior_stemi': {
      const isAnterior = lead === 'V1' || lead === 'V2' || lead === 'V3' || lead === 'V4';
      const isHighLat = lead === 'I' || lead === 'aVL';
      const isInferior = lead === 'II' || lead === 'III' || lead === 'aVF';

      if (isAnterior) {
        // Classic acute LAD "tombstone" STEMI: Q/QS or reduced R with HIGH J-point takeoff directly into convex ST dome (no dip below baseline!)
        const qAmp = lead === 'V1' || lead === 'V2' ? -0.34 : -0.22;
        const rAmp = lead === 'V1' ? 0.18 : lead === 'V2' ? 0.42 : lead === 'V3' ? 0.56 : 0.72;
        const ste = lead === 'V2' || lead === 'V3' ? 0.46 : 0.34;
        v += qAmp * gauss(dt, -0.022, 0.009);
        v += rAmp * gauss(dt, 0.0, 0.012);
        // Smooth elevated J-point bridge + convex tombstone ST-T dome
        v += ste * 0.88 * gauss(dt, 0.036, 0.022);
        v += ste * asymGauss(dt, 0.115, 0.052, 0.088);
      } else if (isHighLat) {
        v += base.q * gauss(dt, -0.020, 0.008);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += 0.14 * asymGauss(dt, 0.11, 0.050, 0.080);
        v += base.t * asymGauss(dt, 0.23, 0.048, 0.038);
      } else if (isInferior) {
        // Crisp horizontal/downsloping reciprocal ST depression directly from J-point
        v += base.q * gauss(dt, -0.020, 0.008);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += base.s * 0.6 * gauss(dt, 0.022, 0.010);
        const dep = lead === 'III' ? -0.22 : -0.16;
        v += dep * gauss(dt, 0.085, 0.042);
        v += dep * 0.65 * asymGauss(dt, 0.18, 0.045, 0.040);
      } else {
        v += base.q * gauss(dt, -0.020, 0.008);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += base.s * gauss(dt, 0.024, 0.011);
        v += base.t * asymGauss(dt, 0.23, 0.048, 0.040);
      }
      break;
    }

    case 'inferior_stemi': {
      const isInf = lead === 'II' || lead === 'III' || lead === 'aVF';
      const isRecip = lead === 'I' || lead === 'aVL';

      if (isInf) {
        // Classic proximal RCA signature: convex ST elevation III > II taking off directly off the descending R limb
        const ste = lead === 'III' ? 0.42 : lead === 'aVF' ? 0.34 : 0.24;
        v += base.q * 1.4 * gauss(dt, -0.022, 0.009);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += ste * 0.85 * gauss(dt, 0.034, 0.022);
        v += ste * asymGauss(dt, 0.125, 0.052, 0.092);
      } else if (isRecip) {
        // Deepest reciprocal horizontal/downsloping ST depression in aVL & I
        v += base.q * gauss(dt, -0.020, 0.008);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += base.s * 0.6 * gauss(dt, 0.022, 0.010);
        const dep = lead === 'aVL' ? -0.26 : -0.17;
        v += dep * gauss(dt, 0.095, 0.044);
        v += dep * 0.65 * asymGauss(dt, 0.20, 0.050, 0.042);
      } else {
        v += base.q * gauss(dt, -0.020, 0.008);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += base.s * gauss(dt, 0.024, 0.011);
        v += base.t * asymGauss(dt, 0.25, 0.052, 0.042);
      }
      break;
    }

    case 'wellens_type_a': {
      v += base.q * gauss(dt, -0.020, 0.008);
      v += base.r * gauss(dt, 0.0, 0.012);
      v += base.s * 0.85 * gauss(dt, 0.024, 0.011);

      if (lead === 'V2' || lead === 'V3') {
        // Textbook Wellens Type A: isoelectric/minimal ST -> crisp initial positive T peak -> steep deep negative inversion
        v += 0.25 * asymGauss(dt, 0.135, 0.030, 0.022);
        v += -0.44 * asymGauss(dt, 0.235, 0.035, 0.050);
      } else if (lead === 'V1' || lead === 'V4') {
        v += 0.15 * asymGauss(dt, 0.140, 0.030, 0.024);
        v += -0.22 * asymGauss(dt, 0.240, 0.038, 0.046);
      } else {
        v += base.t * asymGauss(dt, 0.24, 0.048, 0.040);
      }
      break;
    }

    case 'de_winter': {
      const isAnt = lead === 'V1' || lead === 'V2' || lead === 'V3' || lead === 'V4';
      v += base.q * gauss(dt, -0.020, 0.008);
      v += (lead === 'V1' || lead === 'V2' ? 0.30 : base.r) * gauss(dt, 0.0, 0.012);
      v += (isAnt ? -0.34 : base.s) * gauss(dt, 0.024, 0.012);

      if (isAnt) {
        // Upsloping J-point depression (-2.5mm) launching straight into towering symmetric hyperacute T wave
        const dip = lead === 'V2' || lead === 'V3' ? -0.25 : -0.18;
        const tallT = lead === 'V2' || lead === 'V3' ? 0.84 : 0.62;
        v += dip * gauss(dt, 0.058, 0.024);
        v += tallT * gauss(dt, 0.195, 0.040);
      } else if (lead === 'aVR') {
        // Subtle 1mm ST elevation in aVR
        v += 0.13 * gauss(dt, 0.10, 0.045);
        v += base.t * asymGauss(dt, 0.22, 0.044, 0.038);
      } else {
        v += base.t * asymGauss(dt, 0.22, 0.044, 0.038);
      }
      break;
    }

    case 'pericarditis': {
      v += base.q * gauss(dt, -0.018, 0.008);
      v += base.r * gauss(dt, 0.0, 0.012);
      v += base.s * 0.55 * gauss(dt, 0.021, 0.010);

      if (lead === 'aVR') {
        // Reciprocal ST depression in aVR (opposite to diffuse ST elevation)
        v += -0.16 * gauss(dt, 0.095, 0.042);
        v += base.t * asymGauss(dt, 0.22, 0.044, 0.036);
      } else if (lead === 'V1') {
        v += -0.05 * gauss(dt, 0.09, 0.04);
        v += base.t * asymGauss(dt, 0.22, 0.044, 0.036);
      } else {
        // Diffuse concave ("smiley / saddle") ST elevation scooping up into tall upright T wave
        const jElev = lead === 'II' || lead === 'V4' || lead === 'V5' || lead === 'V3' ? 0.22 : 0.16;
        v += jElev * gauss(dt, 0.048, 0.024);
        v += (jElev * 0.62) * gauss(dt, 0.115, 0.042);
        v += (base.t + 0.15) * asymGauss(dt, 0.215, 0.046, 0.038);
      }
      break;
    }

    case 'aflutter_2_1': {
      // Narrow QRS at 150 bpm; blunted T in inferior leads so the 300/min negative sawtooth F-waves stay unmistakable
      v += base.q * gauss(dt, -0.017, 0.007);
      v += base.r * 0.92 * gauss(dt, 0.0, 0.010);
      v += base.s * 0.7 * gauss(dt, 0.020, 0.009);
      const tScale = lead === 'II' || lead === 'III' || lead === 'aVF' ? 0.22 : 0.65;
      v += base.t * tScale * asymGauss(dt, 0.165, 0.034, 0.028);
      break;
    }

    case 'avnrt': {
      // Narrow rapid QRS (182 bpm) with retrograde P creating pseudo-R' in V1 and pseudo-S in II, III, aVF
      v += base.q * gauss(dt, -0.016, 0.007);
      v += base.r * 0.92 * gauss(dt, 0.0, 0.010);
      v += base.s * 0.9 * gauss(dt, 0.020, 0.009);
      if (lead === 'V1') {
        v += 0.24 * gauss(dt, 0.046, 0.011);
      } else if (lead === 'II' || lead === 'III' || lead === 'aVF') {
        v += -0.22 * gauss(dt, 0.046, 0.011);
      }
      v += base.t * 0.80 * asymGauss(dt, 0.15, 0.034, 0.028);
      break;
    }

    case 'mono_vt': {
      // Wide monomorphic QRS (~175ms), positive precordial concordance V1-V6 + dominant initial R in aVR (Vereckei!)
      // Crisp slurred ventricular shoulder + sharp apex + discordant ST-T (not sinusoidal!)
      const dir = lead === 'aVL' ? -1 : 1;
      const amp = lead === 'V2' || lead === 'V3' || lead === 'II' ? 0.88 : 0.76;
      // Slurred initial ventricular activation + notched apex
      v += dir * amp * 0.62 * asymGauss(dt, -0.008, 0.026, 0.018);
      v += dir * amp * 0.85 * asymGauss(dt, 0.036, 0.022, 0.028);
      // Discordant asymmetric ST-T
      v += -dir * amp * 0.50 * asymGauss(dt, 0.165, 0.042, 0.044);
      break;
    }

    case 'lbbb': {
      // WiLLiaM: Deep broad "W" in V1-V3; broad notched "M" in I, aVL, V5, V6; NO Q waves; appropriate discordant ST-T
      // Scaled cleanly so V1 and V6 never vertically overlap in 2x Focus View
      if (lead === 'V1' || lead === 'V2' || lead === 'V3') {
        v += 0.10 * gauss(dt, -0.048, 0.012);
        // Broad notched W deep S-wave (~155ms)
        v += -0.84 * gauss(dt, -0.008, 0.022);
        v += -0.76 * gauss(dt, 0.038, 0.024);
        // Appropriate discordant ST elevation (<25% of S depth -> Sgarbossa negative) + upright T
        v += 0.18 * gauss(dt, 0.12, 0.042);
        v += 0.34 * asymGauss(dt, 0.24, 0.050, 0.042);
      } else if (lead === 'I' || lead === 'aVL' || lead === 'V5' || lead === 'V6') {
        // Broad notched monophasic R ("M" bunny ears), absent Q wave
        v += 0.76 * gauss(dt, -0.014, 0.020);
        v += 0.84 * gauss(dt, 0.036, 0.023);
        // Discordant ST depression + inverted T
        v += -0.14 * gauss(dt, 0.13, 0.042);
        v += -0.28 * asymGauss(dt, 0.24, 0.048, 0.040);
      } else {
        v += base.r * 0.75 * gauss(dt, 0.01, 0.030);
        v += base.s * 0.9 * gauss(dt, 0.052, 0.024);
        v += -Math.sign(base.r) * 0.18 * asymGauss(dt, 0.24, 0.048, 0.042);
      }
      break;
    }

    case 'wpw': {
      // Textbook WPW: crisp P at -0.102s immediately followed by slurred Delta ramp (-0.068 to -0.008s) into sharp QRS peak
      const deltaSign = lead === 'aVR' || lead === 'V1' ? -1 : 1;
      const deltaAmp = lead === 'II' || lead === 'V4' || lead === 'V5' || lead === 'V6' ? 0.36 : 0.24;
      // Distinct slurred Delta wave shoulder rising straight off the end of the P wave
      v += deltaSign * deltaAmp * asymGauss(dt, -0.024, 0.024, 0.014);
      v += base.r * 0.90 * gauss(dt, 0.012, 0.014);
      v += base.s * 0.75 * gauss(dt, 0.040, 0.014);
      // Secondary discordant T-wave inversion/flattening
      const tPol = lead === 'II' || lead === 'V4' || lead === 'V5' || lead === 'V6' ? -0.20 : base.t * 0.45;
      v += tPol * asymGauss(dt, 0.23, 0.048, 0.040);
      break;
    }

    case 'hyperkalemia': {
      // Widened QRS (~140ms) + dramatic narrow-based tall symmetrical peaked ("tented") T waves
      v += base.q * 1.15 * gauss(dt, -0.034, 0.013);
      v += base.r * 0.76 * gauss(dt, 0.0, 0.022);
      v += base.s * 0.95 * gauss(dt, 0.040, 0.022);

      const isPrecordialPeak = lead === 'V2' || lead === 'V3' || lead === 'V4' || lead === 'V5' || lead === 'II';
      const tHeight = lead === 'aVR' ? -0.68 : isPrecordialPeak ? 0.90 : 0.60;
      // Sharp pinched symmetrical tented T wave (very narrow sigma!)
      v += tHeight * gauss(dt, 0.235, 0.024);
      break;
    }

    case 'brugada_type1': {
      if (lead === 'V1' || lead === 'V2') {
        // Textbook Type 1 Brugada: crisp r' takeoff -> >=2.5mm coved ST downslope directly into deep symmetrical inverted T
        v += -0.10 * gauss(dt, -0.022, 0.008);
        v += 0.56 * gauss(dt, 0.004, 0.012);
        // Smooth convex coved ST descent from J-point
        v += 0.40 * asymGauss(dt, 0.046, 0.020, 0.062);
        // Symmetrical inverted T wave
        v += -0.40 * asymGauss(dt, 0.208, 0.040, 0.046);
      } else {
        v += base.q * gauss(dt, -0.020, 0.008);
        v += base.r * gauss(dt, 0.0, 0.012);
        v += base.s * gauss(dt, 0.024, 0.011);
        v += base.t * asymGauss(dt, 0.23, 0.048, 0.040);
      }
      break;
    }

    case 'tca_toxicity': {
      // Sodium Channel Blocker / TCA Toxicity:
      // Wide QRS (~145ms), terminal rightward axis (tall terminal R' >= 3mm & R/S > 0.7 in aVR),
      // deep slurred terminal S waves in I, aVL, V5-V6, RBBB-like wide terminal R' in V1, prolonged QTc (~510ms).
      if (lead === 'aVR') {
        // Initial negative S (-0.22 mV) followed by hallmark tall broad terminal R' (+0.46 mV = 4.6mm, R/S ~2.1)
        v += -0.22 * gauss(dt, -0.010, 0.014);
        v += 0.46 * asymGauss(dt, 0.056, 0.022, 0.030);
        v += -0.22 * asymGauss(dt, 0.235, 0.038, 0.034);
      } else if (lead === 'I' || lead === 'aVL') {
        // Terminal right-axis mirror: crisp initial R followed by deep wide slurred terminal S wave
        const initR = lead === 'I' ? 0.56 : 0.34;
        const termS = lead === 'I' ? -0.58 : -0.46;
        v += initR * gauss(dt, -0.010, 0.013);
        v += termS * asymGauss(dt, 0.056, 0.022, 0.030);
        v += (lead === 'I' ? 0.22 : 0.14) * asymGauss(dt, 0.235, 0.038, 0.034);
      } else if (lead === 'V1' || lead === 'V2') {
        // Wide RBBB-like / Brugada-phenocopy rsR' with slurred terminal R' and discordant T inversion
        v += 0.18 * gauss(dt, -0.026, 0.010);
        v += -0.30 * gauss(dt, 0.004, 0.013);
        v += (lead === 'V1' ? 0.52 : 0.44) * asymGauss(dt, 0.058, 0.022, 0.028);
        v += (lead === 'V1' ? -0.28 : -0.20) * asymGauss(dt, 0.235, 0.038, 0.034);
      } else if (lead === 'V5' || lead === 'V6') {
        // Lateral wide slurred terminal S wave
        v += (lead === 'V5' ? 0.72 : 0.64) * gauss(dt, -0.010, 0.013);
        v += -0.48 * asymGauss(dt, 0.056, 0.022, 0.030);
        v += 0.22 * asymGauss(dt, 0.235, 0.038, 0.034);
      } else if (lead === 'III' || lead === 'aVF') {
        // Right-axis positive widened QRS
        v += (lead === 'III' ? 0.72 : 0.78) * gauss(dt, -0.004, 0.016);
        v += 0.26 * asymGauss(dt, 0.054, 0.022, 0.028);
        v += 0.18 * asymGauss(dt, 0.235, 0.038, 0.034);
      } else {
        // II, V3, V4: widened QRS with slurred terminal component and prolonged QT
        v += base.q * gauss(dt, -0.024, 0.010);
        v += base.r * 0.85 * gauss(dt, -0.004, 0.016);
        v += (lead === 'II' ? -0.22 : -0.34) * asymGauss(dt, 0.056, 0.022, 0.028);
        v += base.t * 0.85 * asymGauss(dt, 0.235, 0.038, 0.034);
      }
      break;
    }

    case 'complete_av_block': {
      // Wide slow ventricular escape QRS (~135ms)
      v += base.q * 1.1 * gauss(dt, -0.028, 0.012);
      v += base.r * 0.92 * gauss(dt, 0.0, 0.020);
      v += base.s * 1.05 * gauss(dt, 0.036, 0.018);
      v += base.t * 0.95 * asymGauss(dt, 0.25, 0.054, 0.046);
      break;
    }

    default: {
      // Normal narrow QRS-T (AFib, Mobitz I)
      v += base.q * gauss(dt, -0.019, 0.008);
      v += base.r * 0.95 * gauss(dt, 0.0, 0.011);
      v += base.s * 0.9 * gauss(dt, 0.023, 0.010);
      v += base.t * asymGauss(dt, 0.21, 0.044, 0.036);
      break;
    }
  }

  return v;
}

/**
 * Samples the synthetic 12-lead ECG voltage in millivolts (mV) at time `timeSec`.
 * 1.0 mV = 10 mm = 2 large ECG boxes.
 */
export function sampleEcgLead(
  patternId: PatternId,
  lead: LeadName,
  timeSec: number,
  precomputedBeats?: BeatEvent[],
  precomputedIndependentPs?: number[]
): number {
  // Polymorphic twisting ventricular waveform for Torsades de Pointes
  if (patternId === 'torsades') {
    const base = BASE_LEAD_PROFILES[lead];
    const leadScale = lead === 'aVR' ? -0.75 : Math.max(0.58, Math.min(0.82, Math.abs(base.r) * 0.78));
    // Slightly irregular polymorphic frequency modulation (~210-235 bpm)
    const freqPhase = 2 * Math.PI * (3.65 * timeSec + 0.09 * Math.sin(2 * Math.PI * 0.7 * timeSec));
    // Twisting axis envelope (flips polarity every ~1.4s)
    const twistEnv = Math.sin(2 * Math.PI * 0.36 * timeSec + (lead === 'V2' ? 0.45 : 0));
    // Pointed polymorphic ventricular peaks (richer odd/even harmonics than a pure sine)
    const sharpComplex =
      Math.sin(freqPhase) + 0.38 * Math.sin(2 * freqPhase - 0.55) + 0.16 * Math.cos(3 * freqPhase);
    const val = leadScale * 0.72 * twistEnv * sharpComplex + 0.11 * Math.sin(freqPhase * 0.5);
    return Number.isFinite(val) ? val : 0;
  }

  const beats = precomputedBeats ?? getPatternBeatEvents(patternId, timeSec + 1.5);
  let voltage = 0;

  // Baseline atrial activity for AFib & Typical Counterclockwise Atrial Flutter
  if (patternId === 'afib_rvr') {
    const fScale = lead === 'V1' || lead === 'II' ? 0.062 : 0.038;
    voltage +=
      fScale *
      (Math.sin(2 * Math.PI * 6.3 * timeSec) * 0.55 +
        Math.sin(2 * Math.PI * 8.9 * timeSec + 1.4) * 0.35 +
        Math.sin(2 * Math.PI * 11.7 * timeSec + 2.8) * 0.2);
  } else if (patternId === 'aflutter_2_1') {
    // Textbook 300/min (0.20s period) typical counterclockwise flutter waves:
    // Inferior leads II, III, aVF: gradual downward slope -> sharp negative nadir (-0.24 mV) -> rapid steep upstroke!
    // Lead V1: discrete positive upright P-like flutter spikes on a flat baseline!
    const period = 0.20;
    const shifted = timeSec - 0.03;
    const phase = (((shifted % period) + period) % period) / period; // 0..1

    if (lead === 'II' || lead === 'III' || lead === 'aVF') {
      // Negative sawtooth: slow descent 0..0.72 from +0.04 to -0.24, then steep sharp rise 0.72..1.0 back to +0.04
      const saw =
        phase < 0.72
          ? 0.04 - 0.28 * Math.pow(phase / 0.72, 1.35)
          : -0.24 + 0.28 * ((phase - 0.72) / 0.28);
      voltage += saw;
    } else if (lead === 'V1') {
      // Discrete positive upright atrial spikes in V1 at 300/min
      voltage += 0.20 * gauss(phase, 0.76, 0.10);
    } else {
      const subtleSaw = phase < 0.72 ? 0.01 - 0.07 * (phase / 0.72) : -0.06 + 0.07 * ((phase - 0.72) / 0.28);
      voltage += subtleSaw;
    }
  }

  // Sum nearby cardiac beats
  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];
    const dt = timeSec - beat.rTime;
    if (dt < -0.55 || dt > 0.55) continue;
    voltage += evalSingleBeat(patternId, lead, dt, beat.prSec, beat.droppedQrs, beat.isCaptureBeat);
  }

  // Independent marching P-waves (Complete AV Block & Monomorphic VT AV dissociation)
  if (patternId === 'complete_av_block' || patternId === 'mono_vt') {
    const pTimes = precomputedIndependentPs ?? getIndependentPTimes(patternId, timeSec + 1.0);
    const pAmp = BASE_LEAD_PROFILES[lead].p * (patternId === 'complete_av_block' ? 1.15 : 0.75);
    for (let i = 0; i < pTimes.length; i++) {
      const dp = timeSec - pTimes[i];
      if (dp < -0.12 || dp > 0.12) continue;
      voltage += pAmp * gauss(dp, 0, 0.022);
    }
  }

  return Number.isFinite(voltage) ? voltage : 0;
}

/**
 * Computes clinical ECG caliper measurements from screen pixel drag coordinates.
 * Standard ECG speed: 25 mm/s (1 small box = 1mm = 40ms; 1 large box = 5mm = 200ms).
 * Standard ECG gain: 10 mm/mV (1 small box = 0.1mV; 1 large box = 0.5mV).
 */
export function computeCaliperMetrics(
  startX: number,
  endX: number,
  startY: number,
  endY: number,
  pxPerSec: number,
  pxPerMv: number
): CaliperMetrics {
  const safePxPerSec = Math.max(1, pxPerSec);
  const safePxPerMv = Math.max(1, pxPerMv);

  const deltaSec = Math.abs(endX - startX) / safePxPerSec;
  const deltaMs = Math.round(deltaSec * 1000);
  const smallBoxes = Number((deltaMs / 40).toFixed(1));
  const largeBoxes = Number((deltaMs / 200).toFixed(2));
  const rateBpm = deltaMs >= 120 ? Math.round(60000 / deltaMs) : null;
  const deltaMv = Number((Math.abs(endY - startY) / safePxPerMv).toFixed(2));

  return {
    deltaMs,
    smallBoxes,
    largeBoxes,
    rateBpm,
    deltaMv,
  };
}
