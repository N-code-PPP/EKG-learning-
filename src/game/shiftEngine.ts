import type { PatternCategory, PatternId, ShiftSnapshot } from './types';

export type ShiftTrack = 'all' | 'ischemia' | 'arrhythmia' | 'conduction';

export const MAX_VITALITY = 3;
export const DEFAULT_SHIFT_LENGTH = 6;
const STATS_STORAGE_KEY = 'cardiotrace_career_stats_v1';

export interface CareerStats {
  bestScore: number;
  shiftsCleared: number;
  highestStreak: number;
  casesSolved: number;
}

export interface ShiftState {
  track: ShiftTrack;
  caseQueue: PatternId[];
  currentIndex: number;
  vitality: number;
  score: number;
  streak: number;
  maxStreak: number;
  hintsUsed: number;
  correctFirstTry: number;
  wrongAttemptsThisCase: number;
  hintUsedThisCase: boolean;
  missedPatterns: PatternId[];
  status: 'active' | 'victory' | 'defeat';
}

export function selectShiftCases(
  patterns: { id: PatternId; category: PatternCategory }[],
  track: ShiftTrack,
  count = DEFAULT_SHIFT_LENGTH,
  seedOffset = 0
): PatternId[] {
  const pool =
    track === 'all'
      ? patterns.map((p) => p.id)
      : track === 'conduction'
        ? patterns.filter((p) => p.category === 'conduction' || p.category === 'emergency').map((p) => p.id)
        : patterns.filter((p) => p.category === track).map((p) => p.id);

  // Deterministic rotation/shuffle based on seedOffset so every shift feels varied yet testable
  const rotated = [...pool];
  if (rotated.length > 1) {
    const shift = ((seedOffset % rotated.length) + rotated.length) % rotated.length;
    const head = rotated.slice(shift);
    const tail = rotated.slice(0, shift);
    const combined = [...head, ...tail];
    // Interleave slightly for clinical variety across categories
    const result: PatternId[] = [];
    const half = Math.ceil(combined.length / 2);
    for (let i = 0; i < half; i++) {
      result.push(combined[i]);
      if (i + half < combined.length) result.push(combined[i + half]);
    }
    return result.slice(0, Math.min(count, result.length));
  }
  return rotated.slice(0, Math.min(count, rotated.length));
}

export function createShiftState(track: ShiftTrack, caseQueue: PatternId[]): ShiftState {
  return {
    track,
    caseQueue,
    currentIndex: 0,
    vitality: MAX_VITALITY,
    score: 0,
    streak: 0,
    maxStreak: 0,
    hintsUsed: 0,
    correctFirstTry: 0,
    wrongAttemptsThisCase: 0,
    hintUsedThisCase: false,
    missedPatterns: [],
    status: 'active',
  };
}

export function calculateCasePoints(streakAfterHit: number, wrongAttempts: number, hintUsed: boolean): number {
  const base = wrongAttempts === 0 ? 200 : 80;
  const streakBonus = wrongAttempts === 0 ? Math.min(streakAfterHit - 1, 5) * 40 : 0;
  const hintPenalty = hintUsed ? 40 : 0;
  return Math.max(40, base + streakBonus - hintPenalty);
}

export function applyDiagnosisAnswer(
  state: ShiftState,
  isCorrect: boolean
): { nextState: ShiftState; pointsAwarded: number } {
  if (state.status !== 'active') {
    return { nextState: state, pointsAwarded: 0 };
  }

  const currentPatternId = state.caseQueue[state.currentIndex];

  if (isCorrect) {
    const isFirstTry = state.wrongAttemptsThisCase === 0;
    const nextStreak = isFirstTry ? state.streak + 1 : 0;
    const pointsAwarded = calculateCasePoints(nextStreak, state.wrongAttemptsThisCase, state.hintUsedThisCase);
    return {
      pointsAwarded,
      nextState: {
        ...state,
        score: state.score + pointsAwarded,
        streak: nextStreak,
        maxStreak: Math.max(state.maxStreak, nextStreak),
        correctFirstTry: state.correctFirstTry + (isFirstTry ? 1 : 0),
      },
    };
  }

  const nextVitality = Math.max(0, state.vitality - 1);
  const alreadyMissed = state.missedPatterns.includes(currentPatternId);
  return {
    pointsAwarded: 0,
    nextState: {
      ...state,
      vitality: nextVitality,
      streak: 0,
      wrongAttemptsThisCase: state.wrongAttemptsThisCase + 1,
      missedPatterns: alreadyMissed ? state.missedPatterns : [...state.missedPatterns, currentPatternId],
      status: nextVitality <= 0 ? 'defeat' : 'active',
    },
  };
}

export function applyManagementBonus(state: ShiftState, isCorrect: boolean): { nextState: ShiftState; bonus: number } {
  if (state.status !== 'active') return { nextState: state, bonus: 0 };
  const bonus = isCorrect ? 75 : 0;
  return {
    bonus,
    nextState: {
      ...state,
      score: state.score + bonus,
    },
  };
}

export function markHintUsed(state: ShiftState): ShiftState {
  if (state.hintUsedThisCase) return state;
  return {
    ...state,
    hintsUsed: state.hintsUsed + 1,
    hintUsedThisCase: true,
  };
}

export function advanceToNextCase(state: ShiftState): ShiftState {
  if (state.status !== 'active') return state;
  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.caseQueue.length) {
    return {
      ...state,
      status: 'victory',
    };
  }
  return {
    ...state,
    currentIndex: nextIndex,
    wrongAttemptsThisCase: 0,
    hintUsedThisCase: false,
  };
}

export function computeClinicalRank(accuracyPct: number, outcome: 'victory' | 'defeat'): string {
  if (outcome === 'defeat') return 'Intern (Shift Interrupted)';
  if (accuracyPct >= 95) return 'Chief Cardiology Attending';
  if (accuracyPct >= 80) return 'Cardiology Fellow';
  if (accuracyPct >= 65) return 'Senior IM Resident';
  return 'Internal Medicine Intern';
}

export function buildShiftSnapshot(state: ShiftState, previousBestScore: number): ShiftSnapshot {
  const casesCompleted = state.status === 'victory' ? state.caseQueue.length : state.currentIndex;
  const accuracyPct =
    state.caseQueue.length > 0 ? Math.round((state.correctFirstTry / state.caseQueue.length) * 100) : 0;
  const outcome: 'victory' | 'defeat' = state.status === 'victory' ? 'victory' : 'defeat';
  const bestScore = Math.max(previousBestScore, state.score);

  return {
    outcome,
    score: state.score,
    bestScore,
    casesCompleted,
    totalCases: state.caseQueue.length,
    correctFirstTry: state.correctFirstTry,
    maxStreak: state.maxStreak,
    hintsUsed: state.hintsUsed,
    rank: computeClinicalRank(accuracyPct, outcome),
    missedPatterns: state.missedPatterns,
  };
}

export function loadCareerStats(): CareerStats {
  const fallback: CareerStats = {
    bestScore: 0,
    shiftsCleared: 0,
    highestStreak: 0,
    casesSolved: 0,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      shiftsCleared: typeof parsed.shiftsCleared === 'number' ? parsed.shiftsCleared : 0,
      highestStreak: typeof parsed.highestStreak === 'number' ? parsed.highestStreak : 0,
      casesSolved: typeof parsed.casesSolved === 'number' ? parsed.casesSolved : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveCareerStats(stats: CareerStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage issues
  }
}
