import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCaliperMetrics,
  getIndependentPTimes,
  getPatternBeatEvents,
  sampleEcgLead,
  STANDARD_12_LEADS,
} from './ecgMath';
import { EKG_PATTERNS } from '../data/ekgPatterns';

test('all 17 EKG patterns synthesize finite, non-flat waveforms across all 12 leads', () => {
  assert.equal(EKG_PATTERNS.length, 17);

  for (const pattern of EKG_PATTERNS) {
    const beats = getPatternBeatEvents(pattern.id, 4.0);
    const indP = getIndependentPTimes(pattern.id, 4.0);

    for (const lead of STANDARD_12_LEADS) {
      let minV = Infinity;
      let maxV = -Infinity;
      for (let t = 0; t < 2.5; t += 0.01) {
        const v = sampleEcgLead(pattern.id, lead, t, beats, indP);
        assert.ok(Number.isFinite(v), `Non-finite voltage for ${pattern.id} ${lead} at ${t}`);
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
      assert.ok(maxV - minV > 0.15, `Flat signal detected for ${pattern.id} lead ${lead}`);
    }
  }
});

test('STEMI patterns show genuine territorial ST elevation with reciprocal ST depression', () => {
  const antBeats = getPatternBeatEvents('anterior_stemi', 3.0);
  const r0 = antBeats[1].rTime;
  const v2St = sampleEcgLead('anterior_stemi', 'V2', r0 + 0.09, antBeats);
  const lead3St = sampleEcgLead('anterior_stemi', 'III', r0 + 0.09, antBeats);
  assert.ok(v2St >= 0.30, `Anterior STEMI V2 ST elevation expected >=0.30 mV, got ${v2St}`);
  assert.ok(lead3St <= -0.12, `Anterior STEMI Lead III reciprocal depression expected <=-0.12 mV, got ${lead3St}`);

  const infBeats = getPatternBeatEvents('inferior_stemi', 3.0);
  const ir0 = infBeats[1].rTime;
  const infIII = sampleEcgLead('inferior_stemi', 'III', ir0 + 0.09, infBeats);
  const infII = sampleEcgLead('inferior_stemi', 'II', ir0 + 0.09, infBeats);
  const avlDep = sampleEcgLead('inferior_stemi', 'aVL', ir0 + 0.09, infBeats);
  assert.ok(infIII > infII, `Inferior STEMI RCA should have STE III (${infIII}) > II (${infII})`);
  assert.ok(avlDep <= -0.18, `Inferior STEMI should show reciprocal depression in aVL, got ${avlDep}`);
});

test('Wellens Type A, de Winter, Pericarditis, Brugada, LBBB, WPW, Hyperkalemia, and Flutter match textbook criteria', () => {
  // Wellens Type A: biphasic (+ then -) T wave in V2
  const wBeats = getPatternBeatEvents('wellens_type_a', 3.0);
  const wr = wBeats[1].rTime;
  assert.ok(sampleEcgLead('wellens_type_a', 'V2', wr + 0.135, wBeats) >= 0.18, 'Wellens V2 initial +T missing');
  assert.ok(sampleEcgLead('wellens_type_a', 'V2', wr + 0.235, wBeats) <= -0.35, 'Wellens V2 terminal -T missing');

  // de Winter: upsloping J-point depression into tall symmetric T wave in V2 + subtle STE in aVR
  const dBeats = getPatternBeatEvents('de_winter', 3.0);
  const dr = dBeats[1].rTime;
  assert.ok(sampleEcgLead('de_winter', 'V2', dr + 0.058, dBeats) <= -0.15, 'de Winter V2 J-point dip missing');
  assert.ok(sampleEcgLead('de_winter', 'V2', dr + 0.195, dBeats) >= 0.70, 'de Winter V2 rocket T missing');
  assert.ok(sampleEcgLead('de_winter', 'aVR', dr + 0.10, dBeats) >= 0.08, 'de Winter aVR STE missing');

  // Acute Pericarditis: PR depression in II, reciprocal PR elevation + ST depression in aVR
  const pBeats = getPatternBeatEvents('pericarditis', 3.0);
  const pr = pBeats[1].rTime;
  assert.ok(sampleEcgLead('pericarditis', 'II', pr - 0.062, pBeats) <= -0.06, 'Pericarditis II PR depression missing');
  assert.ok(sampleEcgLead('pericarditis', 'aVR', pr - 0.062, pBeats) >= 0.06, 'Pericarditis aVR PR elevation missing');
  assert.ok(sampleEcgLead('pericarditis', 'II', pr + 0.05, pBeats) >= 0.15, 'Pericarditis II concave STE missing');

  // Atrial Flutter 2:1: negative sawtooth nadir in Lead II between QRS beats, positive flutter spike in V1
  const flBeats = getPatternBeatEvents('aflutter_2_1', 3.0);
  let minFlII = Infinity;
  let maxFlV1 = -Infinity;
  for (let t = 0.30; t <= 0.56; t += 0.005) {
    // Check baseline region away from QRS at 0.24 and 0.64
    const vII = sampleEcgLead('aflutter_2_1', 'II', t, flBeats);
    const vV1 = sampleEcgLead('aflutter_2_1', 'V1', t, flBeats);
    if (vII < minFlII) minFlII = vII;
    if (vV1 > maxFlV1) maxFlV1 = vV1;
  }
  assert.ok(minFlII <= -0.15, `Atrial Flutter Lead II must show negative sawtooth dips <= -0.15 mV, got ${minFlII}`);
  assert.ok(maxFlV1 >= 0.14, `Atrial Flutter V1 must show upright positive flutter waves >= 0.14 mV, got ${maxFlV1}`);

  // Brugada Type 1: coved STE in V1 descending into deep inverted T
  const bBeats = getPatternBeatEvents('brugada_type1', 3.0);
  const br = bBeats[1].rTime;
  assert.ok(sampleEcgLead('brugada_type1', 'V1', br + 0.046, bBeats) >= 0.25, 'Brugada V1 coved STE missing');
  assert.ok(sampleEcgLead('brugada_type1', 'V1', br + 0.208, bBeats) <= -0.28, 'Brugada V1 inverted T missing');

  // LBBB: deep dominant negative QRS in V1 ("W"), broad positive QRS in V6 ("M")
  const lBeats = getPatternBeatEvents('lbbb', 3.0);
  const lr = lBeats[1].rTime;
  assert.ok(sampleEcgLead('lbbb', 'V1', lr, lBeats) <= -0.70, 'LBBB V1 deep S missing');
  assert.ok(sampleEcgLead('lbbb', 'V6', lr + 0.036, lBeats) >= 0.70, 'LBBB V6 notched R missing');

  // WPW: short PR < 120ms + positive Delta wave ramp before R peak
  const wpwBeats = getPatternBeatEvents('wpw', 3.0);
  assert.ok(wpwBeats[1].prSec < 0.12, 'WPW PR must be < 120ms');
  assert.ok(sampleEcgLead('wpw', 'V4', wpwBeats[1].rTime - 0.024, wpwBeats) >= 0.25, 'WPW V4 Delta ramp missing');

  // Hyperkalemia: tall narrow peaked T wave in V3
  const kBeats = getPatternBeatEvents('hyperkalemia', 3.0);
  assert.ok(sampleEcgLead('hyperkalemia', 'V3', kBeats[1].rTime + 0.235, kBeats) >= 0.80, 'Hyperkalemia peaked T missing');

  // Sodium Channel Blocker / TCA Toxicity: sinus tachycardia, tall terminal R' >= 3mm & R/S > 0.7 in aVR, deep slurred S in I, R' in V1
  const tcaBeats = getPatternBeatEvents('tca_toxicity', 3.0);
  const tr = tcaBeats[1].rTime;
  const tcaRr = tcaBeats[2].rTime - tcaBeats[1].rTime;
  assert.ok(tcaRr < 0.55, `TCA toxicity should show sinus tachycardia (<0.55s RR), got ${tcaRr}`);
  const avrS = Math.abs(sampleEcgLead('tca_toxicity', 'aVR', tr - 0.010, tcaBeats));
  const avrTermR = sampleEcgLead('tca_toxicity', 'aVR', tr + 0.056, tcaBeats);
  assert.ok(avrTermR >= 0.35, `TCA aVR terminal R' expected >= 0.35 mV (>=3.5mm), got ${avrTermR}`);
  assert.ok(avrTermR / Math.max(0.05, avrS) > 0.7, `TCA aVR R/S ratio expected > 0.7, got ${avrTermR / avrS}`);
  assert.ok(sampleEcgLead('tca_toxicity', 'I', tr + 0.056, tcaBeats) <= -0.45, 'TCA Lead I deep slurred terminal S missing');
  assert.ok(sampleEcgLead('tca_toxicity', 'V1', tr + 0.058, tcaBeats) >= 0.40, 'TCA V1 wide terminal R prime missing');
});

test('AFib RVR produces genuinely irregular R-R intervals while AVNRT is regular', () => {
  const afibBeats = getPatternBeatEvents('afib_rvr', 5.0);
  const afibRRs: number[] = [];
  for (let i = 1; i < Math.min(7, afibBeats.length); i++) {
    afibRRs.push(Number((afibBeats[i].rTime - afibBeats[i - 1].rTime).toFixed(3)));
  }
  const uniqueAfibRRs = new Set(afibRRs);
  assert.ok(uniqueAfibRRs.size >= 4, 'AFib should have irregular beat-to-beat R-R intervals');

  const avnrtBeats = getPatternBeatEvents('avnrt', 3.0);
  const avnrtRRs: number[] = [];
  for (let i = 1; i < Math.min(7, avnrtBeats.length); i++) {
    avnrtRRs.push(Number((avnrtBeats[i].rTime - avnrtBeats[i - 1].rTime).toFixed(3)));
  }
  assert.equal(new Set(avnrtRRs).size, 1, 'AVNRT must have constant R-R intervals');
});

test('Mobitz Type I produces progressive PR prolongation followed by a dropped QRS', () => {
  const beats = getPatternBeatEvents('mobitz_1', 3.5);
  assert.ok(beats.length >= 4);
  assert.ok(beats[1].prSec > beats[0].prSec, 'PR should prolong from beat 1 to beat 2');
  assert.ok(beats[2].prSec > beats[1].prSec, 'PR should prolong from beat 2 to beat 3');
  assert.equal(beats[3].droppedQrs, true, 'Beat 4 in 4:3 Wenckebach should drop QRS');
  assert.equal(beats[4].prSec, beats[0].prSec, 'PR should reset after the dropped beat');
});

test('caliper measurement math computes exact ms, boxes, BPM, and mV', () => {
  const m = computeCaliperMetrics(100, 140, 200, 175, 100, 50);
  assert.equal(m.deltaMs, 400);
  assert.equal(m.smallBoxes, 10);
  assert.equal(m.largeBoxes, 2);
  assert.equal(m.rateBpm, 150);
  assert.equal(m.deltaMv, 0.5);
});
