import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceToNextCase,
  applyDiagnosisAnswer,
  applyManagementBonus,
  buildShiftSnapshot,
  createShiftState,
  markHintUsed,
  MAX_VITALITY,
  selectShiftCases,
} from './shiftEngine';
import { EKG_PATTERNS } from '../data/ekgPatterns';

test('clinical shift awards streak bonuses, handles hint penalties, and reaches victory cleanly', () => {
  const queue = selectShiftCases(EKG_PATTERNS, 'all', 3, 0);
  assert.equal(queue.length, 3);

  let state = createShiftState('all', queue);
  assert.equal(state.vitality, MAX_VITALITY);

  // Case 1: clean first-try hit (+200) + management bonus (+75)
  const r1 = applyDiagnosisAnswer(state, true);
  assert.equal(r1.pointsAwarded, 200);
  state = applyManagementBonus(r1.nextState, true).nextState;
  state = advanceToNextCase(state);

  // Case 2: hint used (-40) + streak 2 (+40) => +200
  state = markHintUsed(state);
  const r2 = applyDiagnosisAnswer(state, true);
  assert.equal(r2.pointsAwarded, 200);
  state = advanceToNextCase(r2.nextState);

  // Case 3: clean hit streak 3 (+280) => advance to victory
  const r3 = applyDiagnosisAnswer(state, true);
  assert.equal(r3.pointsAwarded, 280);
  state = advanceToNextCase(r3.nextState);

  assert.equal(state.status, 'victory');
  const snap = buildShiftSnapshot(state, 500);
  assert.equal(snap.outcome, 'victory');
  assert.equal(snap.bestScore, 755);
  assert.equal(snap.rank, 'Chief Cardiology Attending');
});

test('three wrong diagnoses deplete vitality and trigger shift defeat', () => {
  const queue = selectShiftCases(EKG_PATTERNS, 'ischemia', 4, 1);
  let state = createShiftState('ischemia', queue);

  state = applyDiagnosisAnswer(state, false).nextState;
  assert.equal(state.vitality, 2);
  assert.equal(state.status, 'active');

  state = applyDiagnosisAnswer(state, false).nextState;
  assert.equal(state.vitality, 1);
  assert.equal(state.status, 'active');

  state = applyDiagnosisAnswer(state, false).nextState;
  assert.equal(state.vitality, 0);
  assert.equal(state.status, 'defeat');
  assert.equal(state.missedPatterns.length, 1);

  const snap = buildShiftSnapshot(state, 0);
  assert.equal(snap.outcome, 'defeat');
  assert.equal(snap.rank, 'Intern (Shift Interrupted)');
});
