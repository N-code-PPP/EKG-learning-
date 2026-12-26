import type { PatternId, SrsCardState, SrsRating } from './types';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MIN_EASE = 1.3;
export const DEFAULT_EASE = 2.5;
const STORAGE_KEY = 'cardiotrace_srs_deck_v1';

export function createInitialCard(patternId: PatternId, nowMs = Date.now()): SrsCardState {
  return {
    patternId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE,
    nextReviewAt: nowMs,
    lastReviewedAt: null,
    lapses: 0,
  };
}

export function createInitialDeck(patternIds: PatternId[], nowMs = Date.now()): Record<PatternId, SrsCardState> {
  const deck = {} as Record<PatternId, SrsCardState>;
  for (const id of patternIds) {
    deck[id] = createInitialCard(id, nowMs);
  }
  return deck;
}

/**
 * Pure SM-2 spaced repetition review update.
 * Quality mapping: again = 1, hard = 3, good = 4, easy = 5.
 */
export function reviewCard(card: SrsCardState, rating: SrsRating, nowMs = Date.now()): SrsCardState {
  let { repetitions, intervalDays, easeFactor, lapses } = card;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    easeFactor = Math.max(MIN_EASE, Number((easeFactor - 0.2).toFixed(2)));
    // Re-queue in 5 minutes (or immediately in current study queue)
    return {
      ...card,
      repetitions,
      intervalDays,
      easeFactor,
      lapses,
      lastReviewedAt: nowMs,
      nextReviewAt: nowMs + 5 * 60 * 1000,
    };
  }

  const quality = rating === 'hard' ? 3 : rating === 'good' ? 4 : 5;

  if (repetitions === 0) {
    intervalDays = rating === 'hard' ? 1 : rating === 'good' ? 1 : 4;
  } else if (repetitions === 1) {
    intervalDays = rating === 'hard' ? 2 : rating === 'good' ? 6 : 8;
  } else {
    const raw = intervalDays * easeFactor;
    if (rating === 'hard') {
      intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * 1.2));
    } else if (rating === 'easy') {
      intervalDays = Math.max(intervalDays + 2, Math.round(raw * 1.3));
    } else {
      intervalDays = Math.max(intervalDays + 1, Math.round(raw));
    }
  }

  repetitions += 1;
  const deltaEase = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(MIN_EASE, Number((easeFactor + deltaEase).toFixed(2)));

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    lastReviewedAt: nowMs,
    nextReviewAt: nowMs + intervalDays * DAY_MS,
  };
}

export function formatIntervalPreview(card: SrsCardState, rating: SrsRating): string {
  if (rating === 'again') return '<10m';
  const next = reviewCard(card, rating, 0);
  if (next.intervalDays <= 1) return '1d';
  if (next.intervalDays < 30) return `${next.intervalDays}d`;
  const months = (next.intervalDays / 30).toFixed(1).replace(/\.0$/, '');
  return `${months}mo`;
}

export type MasteryBucket = 'new' | 'learning' | 'review' | 'mastered';

export function getCardMasteryBucket(card: SrsCardState): MasteryBucket {
  if (card.lastReviewedAt === null) return 'new';
  if (card.repetitions === 0 || card.intervalDays < 3) return 'learning';
  if (card.intervalDays >= 14) return 'mastered';
  return 'review';
}

export function getDuePatternIds(
  deck: Record<PatternId, SrsCardState>,
  patternOrder: PatternId[],
  nowMs = Date.now()
): PatternId[] {
  return patternOrder
    .filter((id) => {
      const c = deck[id];
      return !c || c.nextReviewAt <= nowMs;
    })
    .sort((a, b) => {
      const ca = deck[a];
      const cb = deck[b];
      // Prioritize lapsed / learning cards first, then overdue cards, then unseen new cards
      const aLapsed = ca.lapses > 0 && ca.repetitions === 0 ? 0 : ca.lastReviewedAt !== null ? 1 : 2;
      const bLapsed = cb.lapses > 0 && cb.repetitions === 0 ? 0 : cb.lastReviewedAt !== null ? 1 : 2;
      if (aLapsed !== bLapsed) return aLapsed - bLapsed;
      return ca.nextReviewAt - cb.nextReviewAt;
    });
}

export interface DeckStats {
  total: number;
  dueNow: number;
  learning: number;
  mastered: number;
  retentionPct: number;
}

export function computeDeckStats(
  deck: Record<PatternId, SrsCardState>,
  patternIds: PatternId[],
  nowMs = Date.now()
): DeckStats {
  let dueNow = 0;
  let learning = 0;
  let mastered = 0;
  let reviewedCount = 0;
  let passedCount = 0;

  for (const id of patternIds) {
    const card = deck[id];
    if (!card) continue;
    if (card.nextReviewAt <= nowMs) dueNow += 1;
    const bucket = getCardMasteryBucket(card);
    if (bucket === 'learning') learning += 1;
    if (bucket === 'mastered') mastered += 1;
    if (card.lastReviewedAt !== null) {
      reviewedCount += 1;
      if (card.repetitions > 0) passedCount += 1;
    }
  }

  const retentionPct = reviewedCount === 0 ? 100 : Math.round((passedCount / reviewedCount) * 100);
  return {
    total: patternIds.length,
    dueNow,
    learning,
    mastered,
    retentionPct,
  };
}

export function loadDeckFromStorage(patternIds: PatternId[]): Record<PatternId, SrsCardState> {
  const fallback = createInitialDeck(patternIds);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Record<PatternId, SrsCardState>>;
    const merged = { ...fallback };
    for (const id of patternIds) {
      const saved = parsed[id];
      if (saved && typeof saved.easeFactor === 'number' && typeof saved.nextReviewAt === 'number') {
        merged[id] = saved;
      }
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function saveDeckToStorage(deck: Record<PatternId, SrsCardState>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
  } catch {
    // Ignore storage quota issues
  }
}
