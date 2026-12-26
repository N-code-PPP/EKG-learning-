import { useCallback, useEffect, useMemo, useState } from 'react';
import { EKG_PATTERNS, PATTERN_BY_ID } from './data/ekgPatterns';
import { telemetryAudio } from './game/audio';
import {
  advanceToNextCase,
  applyDiagnosisAnswer,
  applyManagementBonus,
  buildShiftSnapshot,
  createShiftState,
  DEFAULT_SHIFT_LENGTH,
  loadCareerStats,
  markHintUsed,
  saveCareerStats,
  selectShiftCases,
  type CareerStats,
  type ShiftState,
  type ShiftTrack,
} from './game/shiftEngine';
import {
  computeDeckStats,
  getDuePatternIds,
  loadDeckFromStorage,
  reviewCard,
  saveDeckToStorage,
} from './game/spacedRepetition';
import type {
  ClinicalOption,
  EcgDisplayTheme,
  EcgViewLayout,
  GameMode,
  GameScreenState,
  PatternId,
  ShiftSnapshot,
  SrsCardState,
  SrsRating,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { ClinicalShiftView } from './components/ClinicalShiftView';
import { SpacedRepetitionView } from './components/SpacedRepetitionView';
import { PatternAtlasView } from './components/PatternAtlasView';
import { PauseModal, ShiftSummaryModal } from './components/GameModals';

const ALL_PATTERN_IDS: PatternId[] = EKG_PATTERNS.map((p) => p.id);

export default function App() {
  const [screenState, setScreenState] = useState<GameScreenState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [mode, setMode] = useState<GameMode>('shift');
  const [selectedTrack, setSelectedTrack] = useState<ShiftTrack>('all');
  const [shiftSeed, setShiftSeed] = useState(0);

  const [shiftState, setShiftState] = useState<ShiftState>(() =>
    createShiftState('all', selectShiftCases(EKG_PATTERNS, 'all', DEFAULT_SHIFT_LENGTH, 0))
  );
  const [shiftSnapshot, setShiftSnapshot] = useState<ShiftSnapshot | null>(null);

  const [careerStats, setCareerStats] = useState<CareerStats>(() => loadCareerStats());
  const [deck, setDeck] = useState<Record<PatternId, SrsCardState>>(() =>
    loadDeckFromStorage(ALL_PATTERN_IDS)
  );
  const [srsExtraQueue, setSrsExtraQueue] = useState<PatternId[] | null>(null);

  // Shared clinical telemetry display state
  const [ecgTheme, setEcgTheme] = useState<EcgDisplayTheme>('paper');
  const [ecgLayout, setEcgLayout] = useState<EcgViewLayout>('12lead');
  const [shiftCluesVisible, setShiftCluesVisible] = useState(false);
  const [caliperActive, setCaliperActive] = useState(false);
  const [muted, setMuted] = useState(false);

  // Mirror game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Persist SM-2 deck changes
  useEffect(() => {
    saveDeckToStorage(deck);
  }, [deck]);

  const deckStats = useMemo(() => computeDeckStats(deck, ALL_PATTERN_IDS), [deck]);

  const srsQueue = useMemo(() => {
    if (srsExtraQueue && srsExtraQueue.length > 0) return srsExtraQueue;
    return getDuePatternIds(deck, ALL_PATTERN_IDS);
  }, [deck, srsExtraQueue]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = telemetryAudio.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) telemetryAudio.playClick();
  }, []);

  const startNewShift = useCallback(
    (trackToRun: ShiftTrack = selectedTrack, nextSeed?: number) => {
      const seed = nextSeed ?? shiftSeed;
      const queue = selectShiftCases(EKG_PATTERNS, trackToRun, DEFAULT_SHIFT_LENGTH, seed);
      setShiftState(createShiftState(trackToRun, queue));
      setShiftSnapshot(null);
      setShiftCluesVisible(false);
      setCaliperActive(false);
      setMode('shift');
      setScreenState('playing');
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      telemetryAudio.playQrsTick();
    },
    [selectedTrack, shiftSeed]
  );

  const openSpacedRepetition = useCallback(() => {
    setSrsExtraQueue(null);
    setMode('srs');
    setScreenState('playing');
    document.body.dataset.state = 'playing';
    telemetryAudio.playClick();
  }, []);

  const openPatternAtlas = useCallback(() => {
    setMode('atlas');
    setScreenState('playing');
    document.body.dataset.state = 'playing';
    telemetryAudio.playClick();
  }, []);

  const returnToTitle = useCallback(() => {
    setScreenState('title');
    document.body.dataset.state = 'title';
    setShiftSnapshot(null);
    telemetryAudio.playClick();
  }, []);

  const finalizeShift = useCallback(
    (finalState: ShiftState) => {
      const snapshot = buildShiftSnapshot(finalState, careerStats.bestScore);
      setShiftSnapshot(snapshot);
      const updatedCareer: CareerStats = {
        bestScore: snapshot.bestScore,
        shiftsCleared: careerStats.shiftsCleared + (snapshot.outcome === 'victory' ? 1 : 0),
        highestStreak: Math.max(careerStats.highestStreak, snapshot.maxStreak),
        casesSolved: careerStats.casesSolved + snapshot.casesCompleted,
      };
      setCareerStats(updatedCareer);
      saveCareerStats(updatedCareer);

      if (snapshot.outcome === 'victory') {
        telemetryAudio.playVictory();
      } else {
        telemetryAudio.playDefeat();
      }
      setScreenState('gameover');
    },
    [careerStats]
  );

  const handleAnswerDiagnosis = useCallback(
    (option: ClinicalOption) => {
      const activeId = shiftState.caseQueue[shiftState.currentIndex];
      const { nextState } = applyDiagnosisAnswer(shiftState, option.isCorrect);
      setShiftState(nextState);

      if (option.isCorrect) {
        telemetryAudio.playCorrect(nextState.streak);
        setShiftCluesVisible(true);
        // Record clean recall boost in SM-2 if solved on first try without wrong attempt
        if (shiftState.wrongAttemptsThisCase === 0) {
          setDeck((prev) => ({
            ...prev,
            [activeId]: reviewCard(prev[activeId], 'good'),
          }));
        }
      } else {
        telemetryAudio.playWrong();
        // Automatically illuminate visual clues on wrong answer so clinician learns immediately
        setShiftCluesVisible(true);
        // Flag pattern as lapsed ('again') in SM-2 spaced repetition deck
        setDeck((prev) => ({
          ...prev,
          [activeId]: reviewCard(prev[activeId], 'again'),
        }));

        if (nextState.status === 'defeat') {
          window.setTimeout(() => {
            finalizeShift(nextState);
          }, 480);
        }
      }
    },
    [shiftState, finalizeShift]
  );

  const handleAnswerManagement = useCallback((isCorrect: boolean) => {
    setShiftState((prev) => {
      const { nextState } = applyManagementBonus(prev, isCorrect);
      return nextState;
    });
    if (isCorrect) {
      telemetryAudio.playCorrect(2);
    } else {
      telemetryAudio.playClick();
    }
  }, []);

  const handleNextCase = useCallback(() => {
    const next = advanceToNextCase(shiftState);
    setShiftState(next);
    if (next.status === 'victory') {
      finalizeShift(next);
    } else {
      setShiftCluesVisible(false);
      setCaliperActive(false);
      telemetryAudio.playQrsTick();
    }
  }, [shiftState, finalizeShift]);

  const handleToggleShiftClues = useCallback(() => {
    setShiftCluesVisible((prev) => {
      const next = !prev;
      if (next) {
        telemetryAudio.playClueReveal();
        setShiftState((s) => markHintUsed(s));
      } else {
        telemetryAudio.playClick();
      }
      return next;
    });
  }, []);

  const handleRateSrsCard = useCallback((patternId: PatternId, rating: SrsRating) => {
    setDeck((prev) => ({
      ...prev,
      [patternId]: reviewCard(prev[patternId], rating),
    }));
    setSrsExtraQueue((prev) => {
      if (!prev) return null;
      const remaining = prev.slice(1);
      if (rating === 'again') {
        return [...remaining, patternId];
      }
      return remaining.length > 0 ? remaining : null;
    });
    if (rating === 'again') {
      telemetryAudio.playWrong();
    } else {
      telemetryAudio.playCorrect(rating === 'easy' ? 3 : 1);
    }
  }, []);

  const handleQueueForReview = useCallback((patternId: PatternId) => {
    setDeck((prev) => ({
      ...prev,
      [patternId]: {
        ...prev[patternId],
        nextReviewAt: Date.now() - 1000,
      },
    }));
    telemetryAudio.playClueReveal();
  }, []);

  // Global keyboard shortcuts (Title Enter/Space, Esc/P Pause, M Mute, C Caliper, L Layout, T Theme, V Clues)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (screenState === 'title') {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startNewShift(selectedTrack);
        } else if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          handleToggleMute();
        }
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (e.key === 'Escape' || (e.key.toLowerCase() === 'p' && mode === 'shift')) {
        if (screenState === 'playing' && mode === 'shift') {
          e.preventDefault();
          setScreenState('paused');
          telemetryAudio.playClick();
          return;
        }
        if (screenState === 'paused') {
          e.preventDefault();
          setScreenState('playing');
          telemetryAudio.playClick();
          return;
        }
      }

      if (screenState !== 'playing') return;

      const lower = e.key.toLowerCase();
      if (lower === 'c') {
        e.preventDefault();
        setCaliperActive((v) => !v);
        telemetryAudio.playClick();
      } else if (lower === 'l') {
        e.preventDefault();
        setEcgLayout((v) => (v === '12lead' ? 'focus' : '12lead'));
        telemetryAudio.playClick();
      } else if (lower === 't') {
        e.preventDefault();
        setEcgTheme((v) => (v === 'paper' ? 'monitor' : 'paper'));
        telemetryAudio.playClick();
      } else if (lower === 'v' && mode === 'shift') {
        e.preventDefault();
        handleToggleShiftClues();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenState, mode, selectedTrack, startNewShift, handleToggleMute, handleToggleShiftClues]);

  if (screenState === 'title') {
    return (
      <TitleScreen
        selectedTrack={selectedTrack}
        onSelectTrack={(t) => {
          setSelectedTrack(t);
          telemetryAudio.playClick();
        }}
        onStartShift={() => startNewShift(selectedTrack)}
        onOpenSrs={openSpacedRepetition}
        onOpenAtlas={openPatternAtlas}
        careerStats={careerStats}
        deckStats={deckStats}
        muted={muted}
        onToggleMute={handleToggleMute}
      />
    );
  }

  const activeShiftPatternId = shiftState.caseQueue[shiftState.currentIndex] ?? 'anterior_stemi';
  const activeShiftPattern = PATTERN_BY_ID[activeShiftPatternId] ?? EKG_PATTERNS[0];

  return (
    <div className="relative w-full h-full">
      {mode === 'shift' && (
        <ClinicalShiftView
          shiftState={shiftState}
          pattern={activeShiftPattern}
          theme={ecgTheme}
          layout={ecgLayout}
          showClues={shiftCluesVisible}
          caliperActive={caliperActive}
          paused={screenState !== 'playing'}
          muted={muted}
          onToggleTheme={() => {
            setEcgTheme((v) => (v === 'paper' ? 'monitor' : 'paper'));
            telemetryAudio.playClick();
          }}
          onToggleLayout={() => {
            setEcgLayout((v) => (v === '12lead' ? 'focus' : '12lead'));
            telemetryAudio.playClick();
          }}
          onToggleClues={handleToggleShiftClues}
          onToggleCaliper={() => {
            setCaliperActive((v) => !v);
            telemetryAudio.playClick();
          }}
          onToggleMute={handleToggleMute}
          onPause={() => {
            setScreenState('paused');
            telemetryAudio.playClick();
          }}
          onReturnTitle={returnToTitle}
          onAnswerDiagnosis={handleAnswerDiagnosis}
          onAnswerManagement={handleAnswerManagement}
          onNextCase={handleNextCase}
        />
      )}

      {mode === 'srs' && (
        <SpacedRepetitionView
          deck={deck}
          deckStats={deckStats}
          queue={srsQueue}
          theme={ecgTheme}
          layout={ecgLayout}
          caliperActive={caliperActive}
          muted={muted}
          onToggleTheme={() => {
            setEcgTheme((v) => (v === 'paper' ? 'monitor' : 'paper'));
            telemetryAudio.playClick();
          }}
          onToggleLayout={() => {
            setEcgLayout((v) => (v === '12lead' ? 'focus' : '12lead'));
            telemetryAudio.playClick();
          }}
          onToggleCaliper={() => {
            setCaliperActive((v) => !v);
            telemetryAudio.playClick();
          }}
          onToggleMute={handleToggleMute}
          onRateCard={handleRateSrsCard}
          onStartExtraPractice={() => {
            setSrsExtraQueue([...ALL_PATTERN_IDS]);
            telemetryAudio.playClick();
          }}
          onReturnTitle={returnToTitle}
          onStartShift={() => startNewShift(selectedTrack)}
        />
      )}

      {mode === 'atlas' && (
        <PatternAtlasView
          deck={deck}
          theme={ecgTheme}
          layout={ecgLayout}
          caliperActive={caliperActive}
          muted={muted}
          onToggleTheme={() => {
            setEcgTheme((v) => (v === 'paper' ? 'monitor' : 'paper'));
            telemetryAudio.playClick();
          }}
          onToggleLayout={() => {
            setEcgLayout((v) => (v === '12lead' ? 'focus' : '12lead'));
            telemetryAudio.playClick();
          }}
          onToggleCaliper={() => {
            setCaliperActive((v) => !v);
            telemetryAudio.playClick();
          }}
          onToggleMute={handleToggleMute}
          onQueueForReview={handleQueueForReview}
          onReturnTitle={returnToTitle}
          onStartShift={() => startNewShift(selectedTrack)}
          onOpenSrs={openSpacedRepetition}
        />
      )}

      {screenState === 'paused' && (
        <PauseModal
          onResume={() => {
            setScreenState('playing');
            telemetryAudio.playClick();
          }}
          onRestart={() => {
            const nextSeed = shiftSeed + 1;
            setShiftSeed(nextSeed);
            startNewShift(selectedTrack, nextSeed);
          }}
          onReturnTitle={returnToTitle}
        />
      )}

      {screenState === 'gameover' && shiftSnapshot && (
        <ShiftSummaryModal
          snapshot={shiftSnapshot}
          onPlayAgain={() => {
            const nextSeed = shiftSeed + 1;
            setShiftSeed(nextSeed);
            startNewShift(selectedTrack, nextSeed);
          }}
          onOpenSrs={openSpacedRepetition}
          onReturnTitle={returnToTitle}
        />
      )}
    </div>
  );
}
