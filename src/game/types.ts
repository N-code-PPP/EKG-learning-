export type LeadName =
  | 'I'
  | 'II'
  | 'III'
  | 'aVR'
  | 'aVL'
  | 'aVF'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6';

export type PatternCategory =
  | 'ischemia'
  | 'arrhythmia'
  | 'conduction'
  | 'emergency';

export type PatternId =
  | 'anterior_stemi'
  | 'inferior_stemi'
  | 'wellens_type_a'
  | 'de_winter'
  | 'pericarditis'
  | 'afib_rvr'
  | 'aflutter_2_1'
  | 'avnrt'
  | 'mono_vt'
  | 'torsades'
  | 'mobitz_1'
  | 'complete_av_block'
  | 'lbbb'
  | 'wpw'
  | 'hyperkalemia'
  | 'brugada_type1'
  | 'tca_toxicity';

export type GameMode = 'shift' | 'srs' | 'atlas';
export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';
export type EcgDisplayTheme = 'paper' | 'monitor';
export type EcgViewLayout = '12lead' | 'focus';

export type VisualClueKind =
  | 'st_elevation_arc'
  | 'reciprocal_mirror'
  | 'biphasic_t_flag'
  | 'dewinter_ramp'
  | 'pr_depression_smile'
  | 'irregular_rr_brackets'
  | 'sawtooth_baseline'
  | 'retrograde_p_notch'
  | 'wide_qrs_av_dissoc'
  | 'torsades_envelope'
  | 'wenckebach_ladder'
  | 'complete_block_march'
  | 'william_morphology'
  | 'delta_ramp'
  | 'peaked_t_tent'
  | 'brugada_coved'
  | 'tca_avr_terminal_r';

export interface VisualClueSpec {
  kind: VisualClueKind;
  headline: string;
  memoryHook: string;
  targetLeads: LeadName[];
  reciprocalLeads?: LeadName[];
  calloutText: string;
}

export interface ClinicalOption {
  id: string;
  label: string;
  isCorrect: boolean;
  wrongExplanation: string;
}

export interface ManagementQuestion {
  prompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    rationale: string;
  }[];
}

export interface EcgPattern {
  id: PatternId;
  name: string;
  shortName: string;
  category: PatternCategory;
  categoryLabel: string;
  difficulty: 'Core' | 'Resident' | 'Fellow';
  heartRateBpm: number;
  qrsMs: number;
  prMs: number | null;
  qtcMs: number;
  focusLeads: LeadName[];
  rhythmLead: LeadName;
  visualClue: VisualClueSpec;
  criteria: string[];
  pearl: string;
  pitfall: string;
  mimicId: PatternId;
  mimicContrast: string;
  vignette: {
    patient: string;
    chiefComplaint: string;
    vitals: string;
    context: string;
  };
  diagnosisOptions: ClinicalOption[];
  managementQuestion: ManagementQuestion;
}

export interface CaliperMetrics {
  deltaMs: number;
  smallBoxes: number;
  largeBoxes: number;
  rateBpm: number | null;
  deltaMv: number;
}

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface SrsCardState {
  patternId: PatternId;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt: number | null;
  lapses: number;
}

export interface ShiftSnapshot {
  outcome: 'victory' | 'defeat';
  score: number;
  bestScore: number;
  casesCompleted: number;
  totalCases: number;
  correctFirstTry: number;
  maxStreak: number;
  hintsUsed: number;
  rank: string;
  missedPatterns: PatternId[];
}
