import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDeckStats,
  createInitialCard,
  createInitialDeck,
  DAY_MS,
  formatIntervalPreview,
  getDuePatternIds,
  MIN_EASE,
  reviewCard,
} from './spacedRepetition';
import type { PatternId } from './types';

test('SM-2 grows intervals on consecutive Good reviews and preserves ease floor', () => {
  const t0 = 1_700_000_000_000;
  let card = createInitialCard('anterior_stemi', t0);

  card = reviewCard(card, 'good', t0);
  assert.equal(card.repetitions, 1);
  assert.equal(card.intervalDays, 1);
  assert.equal(card.nextReviewAt, t0 + DAY_MS);

  card = reviewCard(card, 'good', t0 + DAY_MS);
  assert.equal(card.repetitions, 2);
  assert.equal(card.intervalDays, 6);

  card = reviewCard(card, 'good', t0 + 7 * DAY_MS);
  assert.equal(card.repetitions, 3);
  assert.ok(card.intervalDays >= 14, 'Third consecutive Good review should reach mastered interval');
});

test('SM-2 resets repetitions and increments lapses on Again rating without dropping below MIN_EASE', () => {
  const t0 = 1_700_000_000_000;
  let card = createInitialCard('wellens_type_a', t0);
  card = reviewCard(card, 'good', t0);
  card = reviewCard(card, 'good', t0 + DAY_MS);

  for (let i = 0; i < 10; i++) {
    card = reviewCard(card, 'again', t0 + 2 * DAY_MS);
  }
  assert.equal(card.repetitions, 0);
  assert.equal(card.intervalDays, 0);
  assert.equal(card.lapses, 10);
  assert.ok(card.easeFactor >= MIN_EASE);
});

test('due queue prioritizes lapsed learning cards before unseen cards and computes retention stats', () => {
  const ids: PatternId[] = ['anterior_stemi', 'inferior_stemi', 'afib_rvr'];
  const t0 = 1_700_000_000_000;
  const deck = createInitialDeck(ids, t0);

  // Mark inferior_stemi as Good (due tomorrow)
  deck.inferior_stemi = reviewCard(deck.inferior_stemi, 'good', t0);
  // Mark afib_rvr as Again (due in 5 min)
  deck.afib_rvr = reviewCard(deck.afib_rvr, 'again', t0);

  // Check 10 minutes later: afib_rvr (lapsed) should be ahead of anterior_stemi (unseen), inferior_stemi not due yet
  const due = getDuePatternIds(deck, ids, t0 + 10 * 60 * 1000);
  assert.deepEqual(due, ['afib_rvr', 'anterior_stemi']);

  const stats = computeDeckStats(deck, ids, t0 + 10 * 60 * 1000);
  assert.equal(stats.total, 3);
  assert.equal(stats.dueNow, 2);
  assert.equal(stats.retentionPct, 50); // 1 passed (inferior_stemi) out of 2 reviewed
  assert.equal(formatIntervalPreview(deck.anterior_stemi, 'again'), '<10m');
  assert.equal(formatIntervalPreview(deck.anterior_stemi, 'easy'), '4d');
});
