import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  playButtonClickSound,
  playDrawSound,
  playGameStartSound,
  playMoveSound,
  playVictorySound,
} from './audio/soundEngine';
import { Board } from './components/Board';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { ConfirmDialog } from './components/ConfirmDialog';
import { GameLogo } from './components/GameLogo';
import { MatchReplayModal } from './components/MatchReplayModal';
import { PlayerCard } from './components/PlayerCard';
import { ScoreBoard } from './components/ScoreBoard';
import { SettingsView } from './components/SettingsView';
import { StatisticsView } from './components/StatisticsView';
import { SymbolIcon } from './components/SymbolIcon';
import { selectAIMove } from './engine/aiEngine';
import {
  deriveSnapshotFromHistory,
  evaluateBoard,
  getExpiringCellIndex,
  getOppositeSymbol,
  getWillVanishIndex,
} from './engine/gameLogic';
import {
  DEFAULT_STATS,
  getThemeSoundPreset,
  loadSettings,
  loadStats,
  saveSettings,
  saveStats,
} from './storage/persistence';
import {
  AIDifficulty,
  AppTab,
  GameSettings,
  GameStats,
  MatchRecord,
  MoveRecord,
  SeriesFormat,
  WinEvaluation,
} from './types/game';

export function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [activeTab, setActiveTab] = useState<AppTab>('game');

  // Match & session state (board & queues are deterministically derived from moveHistory)
  const [roundStarter, setRoundStarter] = useState<'p1' | 'p2'>('p1');
  const [currentPlayer, setCurrentPlayer] = useState<'p1' | 'p2'>('p1');
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Series counters (Best-of-3 / Best-of-5)
  const [seriesP1Wins, setSeriesP1Wins] = useState(0);
  const [seriesP2Wins, setSeriesP2Wins] = useState(0);
  const [seriesGameNumber, setSeriesGameNumber] = useState(1);

  // Session counters (cleanly track current play session without double-counting)
  const [sessionP1Wins, setSessionP1Wins] = useState(0);
  const [sessionP2Wins, setSessionP2Wins] = useState(0);
  const [sessionDraws, setSessionDraws] = useState(0);
  const [sessionMatches, setSessionMatches] = useState(0);

  // Last completed match record for instant post-match replay
  const [lastCompletedMatch, setLastCompletedMatch] =
    useState<MatchRecord | null>(null);
  const [replayMatch, setReplayMatch] = useState<MatchRecord | null>(null);

  // Confirmation modal for restarting an unfinished match
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);

  // Guards to eliminate stale AI timers and guarantee single match recording
  const roundIdRef = useRef<number>(1);
  const recordedRoundIdRef = useRef<number | null>(null);
  const aiTimerRef = useRef<number | null>(null);

  const p1Symbol = settings.player1Symbol;
  const p2Symbol = getOppositeSymbol(p1Symbol);

  const p1Name = settings.player1Name.trim() || 'Player 1';
  const p2Label =
    settings.mode === 'ai'
      ? `AI (${settings.difficulty.charAt(0).toUpperCase() + settings.difficulty.slice(1)})`
      : settings.player2Name.trim() || 'Player 2';

  const p1Color = p1Symbol === 'X' ? settings.xColor : settings.oColor;
  const p2Color = p2Symbol === 'X' ? settings.xColor : settings.oColor;

  const { board, xQueue, oQueue } = useMemo(
    () => deriveSnapshotFromHistory(moveHistory, settings.variant),
    [moveHistory, settings.variant]
  );

  const evaluation: WinEvaluation = useMemo(
    () => evaluateBoard(board, settings.variant),
    [board, settings.variant]
  );
  const currentTurnSymbol = currentPlayer === 'p1' ? p1Symbol : p2Symbol;
  const expiringCellIndex = useMemo(
    () =>
      getExpiringCellIndex(
        xQueue,
        oQueue,
        currentTurnSymbol,
        settings.variant,
        evaluation.status === 'playing'
      ),
    [xQueue, oQueue, currentTurnSymbol, settings.variant, evaluation.status]
  );
  const lastMoveIndex =
    moveHistory.length > 0 ? moveHistory[moveHistory.length - 1].index : null;

  const seriesTargetWins =
    settings.seriesFormat > 1 ? Math.ceil(settings.seriesFormat / 2) : 1;
  const seriesWinner: 'p1' | 'p2' | null =
    settings.seriesFormat > 1
      ? seriesP1Wins >= seriesTargetWins
        ? 'p1'
        : seriesP2Wins >= seriesTargetWins
        ? 'p2'
        : null
      : null;

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setIsAiThinking(false);
  }, []);

  const resetSeriesCounters = useCallback(() => {
    setSeriesP1Wins(0);
    setSeriesP2Wins(0);
    setSeriesGameNumber(1);
  }, []);

  // Apply theme and animation preferences to root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute(
      'data-animations',
      settings.animationsEnabled ? 'on' : 'off'
    );
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  useEffect(() => {
    return () => {
      clearAiTimer();
    };
  }, [clearAiTimer]);

  const recordCompletedMatch = useCallback(
    (
      result: WinEvaluation,
      completedMoves: MoveRecord[],
      roundId: number
    ) => {
      if (recordedRoundIdRef.current === roundId) {
        return;
      }
      recordedRoundIdRef.current = roundId;
      const totalMoves = completedMoves.length;

      if (result.status === 'won' && result.winnerSymbol !== null) {
        const winnerIsP1 = result.winnerSymbol === p1Symbol;
        const winnerRole: MatchRecord['winnerRole'] = winnerIsP1
          ? 'p1'
          : settings.mode === 'ai'
          ? 'ai'
          : 'p2';
        const winnerName = winnerIsP1 ? p1Name : p2Label;

        setSessionMatches((m) => m + 1);
        if (winnerIsP1) {
          setSessionP1Wins((s) => s + 1);
          if (settings.seriesFormat > 1) {
            setSeriesP1Wins((s) => s + 1);
          }
        } else {
          setSessionP2Wins((s) => s + 1);
          if (settings.seriesFormat > 1) {
            setSeriesP2Wins((s) => s + 1);
          }
        }

        playVictorySound(
          settings.soundEnabled,
          settings.soundVolume,
          settings.soundEffects.victory
        );

        const record: MatchRecord = {
          id: `${Date.now()}-${roundId}`,
          timestamp: Date.now(),
          mode: settings.mode,
          variant: settings.variant,
          difficulty: settings.mode === 'ai' ? settings.difficulty : undefined,
          seriesFormat:
            settings.seriesFormat > 1 ? settings.seriesFormat : undefined,
          seriesGameNumber:
            settings.seriesFormat > 1 ? seriesGameNumber : undefined,
          winnerRole,
          winnerName,
          winnerSymbol: result.winnerSymbol,
          p1Name,
          p2Name: p2Label,
          p1Symbol,
          movesCount: totalMoves,
          moves: completedMoves,
        };

        setLastCompletedMatch(record);

        setStats((prev) => {
          const nextStreak = winnerIsP1 ? prev.currentStreak + 1 : 0;
          const nextBestStreak = Math.max(prev.bestStreak, nextStreak);
          const nextByDiff = { ...prev.byDifficulty };

          if (settings.mode === 'ai') {
            const diffStats = prev.byDifficulty[settings.difficulty];
            nextByDiff[settings.difficulty] = {
              wins: diffStats.wins + (winnerIsP1 ? 1 : 0),
              losses: diffStats.losses + (winnerIsP1 ? 0 : 1),
              draws: diffStats.draws,
            };
          }

          return {
            ...prev,
            totalMatches: prev.totalMatches + 1,
            playerWins: prev.playerWins + (winnerIsP1 ? 1 : 0),
            aiWins:
              prev.aiWins + (!winnerIsP1 && settings.mode === 'ai' ? 1 : 0),
            localP2Wins:
              prev.localP2Wins +
              (!winnerIsP1 && settings.mode === 'local' ? 1 : 0),
            currentStreak: nextStreak,
            bestStreak: nextBestStreak,
            byDifficulty: nextByDiff,
            matchHistory: [record, ...prev.matchHistory].slice(0, 50),
          };
        });
      } else if (result.status === 'draw') {
        setSessionMatches((m) => m + 1);
        setSessionDraws((d) => d + 1);
        playDrawSound(
          settings.soundEnabled,
          settings.soundVolume,
          settings.soundEffects.draw
        );

        const record: MatchRecord = {
          id: `${Date.now()}-${roundId}`,
          timestamp: Date.now(),
          mode: settings.mode,
          variant: settings.variant,
          difficulty: settings.mode === 'ai' ? settings.difficulty : undefined,
          seriesFormat:
            settings.seriesFormat > 1 ? settings.seriesFormat : undefined,
          seriesGameNumber:
            settings.seriesFormat > 1 ? seriesGameNumber : undefined,
          winnerRole: 'draw',
          winnerName: 'Draw',
          winnerSymbol: null,
          p1Name,
          p2Name: p2Label,
          p1Symbol,
          movesCount: totalMoves,
          moves: completedMoves,
        };

        setLastCompletedMatch(record);

        setStats((prev) => {
          const nextByDiff = { ...prev.byDifficulty };
          if (settings.mode === 'ai') {
            const diffStats = prev.byDifficulty[settings.difficulty];
            nextByDiff[settings.difficulty] = {
              ...diffStats,
              draws: diffStats.draws + 1,
            };
          }

          return {
            ...prev,
            totalMatches: prev.totalMatches + 1,
            draws: prev.draws + 1,
            currentStreak: 0,
            byDifficulty: nextByDiff,
            matchHistory: [record, ...prev.matchHistory].slice(0, 50),
          };
        });
      }
    },
    [
      p1Name,
      p1Symbol,
      p2Label,
      seriesGameNumber,
      settings.difficulty,
      settings.mode,
      settings.seriesFormat,
      settings.soundEnabled,
      settings.soundEffects,
      settings.soundVolume,
      settings.variant,
    ]
  );

  // Start a fresh match (advances starter if alternating rule is active, manages series progression)
  const startNewGame = useCallback(
    (forceNewSeries = false) => {
      clearAiTimer();
      roundIdRef.current += 1;
      recordedRoundIdRef.current = null;
      setLastCompletedMatch(null);

      const shouldResetSeries =
        forceNewSeries ||
        settings.seriesFormat === 1 ||
        seriesWinner !== null;

      if (shouldResetSeries) {
        resetSeriesCounters();
      } else if (evaluation.status !== 'playing') {
        setSeriesGameNumber((g) => g + 1);
      }

      const nextStarter: 'p1' | 'p2' =
        forceNewSeries || settings.startingRule === 'p1' || seriesWinner !== null
          ? 'p1'
          : roundStarter === 'p1'
          ? 'p2'
          : 'p1';

      setMoveHistory([]);
      setRoundStarter(nextStarter);
      setCurrentPlayer(nextStarter);
      playGameStartSound(
        settings.soundEnabled,
        settings.soundVolume,
        settings.soundEffects.start
      );
    },
    [
      clearAiTimer,
      evaluation.status,
      resetSeriesCounters,
      roundStarter,
      seriesWinner,
      settings.seriesFormat,
      settings.soundEnabled,
      settings.soundEffects.start,
      settings.soundVolume,
      settings.startingRule,
    ]
  );

  // Restart current match from move 0 keeping the same roundStarter and series score
  const restartCurrentMatch = useCallback(() => {
    clearAiTimer();
    roundIdRef.current += 1;
    recordedRoundIdRef.current = null;
    setLastCompletedMatch(null);

    setMoveHistory([]);
    setCurrentPlayer(roundStarter);
    playButtonClickSound(
      settings.soundEnabled,
      settings.soundVolume,
      settings.soundEffects.click
    );
  }, [
    clearAiTimer,
    roundStarter,
    settings.soundEnabled,
    settings.soundVolume,
    settings.soundEffects.click,
  ]);

  const handleRestartClick = useCallback(() => {
    if (evaluation.status === 'playing' && moveHistory.length > 0) {
      setConfirmRestartOpen(true);
      return;
    }
    restartCurrentMatch();
  }, [evaluation.status, moveHistory.length, restartCurrentMatch]);

  const handleCellClick = useCallback(
    (index: number) => {
      if (
        evaluation.status !== 'playing' ||
        isAiThinking ||
        board[index] !== null
      ) {
        return;
      }
      if (settings.mode === 'ai' && currentPlayer === 'p2') {
        return;
      }

      const activeRoundId = roundIdRef.current;
      const symbolToPlace = currentPlayer === 'p1' ? p1Symbol : p2Symbol;
      const vanishedIndex = getWillVanishIndex(
        xQueue,
        oQueue,
        symbolToPlace,
        settings.variant
      );

      const nextHistory: MoveRecord[] = [
        ...moveHistory,
        {
          index,
          symbol: symbolToPlace,
          player: currentPlayer,
          moveNumber: moveHistory.length + 1,
          vanishedIndex,
        },
      ];

      const { board: nextBoard } = deriveSnapshotFromHistory(
        nextHistory,
        settings.variant
      );

      setMoveHistory(nextHistory);
      playMoveSound(
        symbolToPlace,
        settings.soundEnabled,
        settings.soundVolume,
        settings.soundEffects.move
      );

      const nextEval = evaluateBoard(nextBoard, settings.variant);
      if (nextEval.status !== 'playing') {
        recordCompletedMatch(nextEval, nextHistory, activeRoundId);
        return;
      }

      setCurrentPlayer(currentPlayer === 'p1' ? 'p2' : 'p1');
    },
    [
      board,
      currentPlayer,
      evaluation.status,
      isAiThinking,
      moveHistory,
      oQueue,
      p1Symbol,
      p2Symbol,
      recordCompletedMatch,
      settings.mode,
      settings.soundEnabled,
      settings.soundEffects.move,
      settings.soundVolume,
      settings.variant,
      xQueue,
    ]
  );

  // AI Turn Execution Effect
  useEffect(() => {
    if (
      settings.mode !== 'ai' ||
      currentPlayer !== 'p2' ||
      evaluation.status !== 'playing'
    ) {
      return;
    }

    const activeRoundId = roundIdRef.current;
    setIsAiThinking(true);

    const delayMs = 420;
    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null;
      if (roundIdRef.current !== activeRoundId) {
        setIsAiThinking(false);
        return;
      }

      const aiMove = selectAIMove(
        board,
        p2Symbol,
        settings.difficulty,
        settings.variant,
        xQueue,
        oQueue
      );
      setIsAiThinking(false);

      if (aiMove === null || board[aiMove] !== null) {
        return;
      }

      const vanishedIndex = getWillVanishIndex(
        xQueue,
        oQueue,
        p2Symbol,
        settings.variant
      );

      const nextHistory: MoveRecord[] = [
        ...moveHistory,
        {
          index: aiMove,
          symbol: p2Symbol,
          player: 'p2',
          moveNumber: moveHistory.length + 1,
          vanishedIndex,
        },
      ];

      const { board: nextBoard } = deriveSnapshotFromHistory(
        nextHistory,
        settings.variant
      );

      setMoveHistory(nextHistory);
      playMoveSound(
        p2Symbol,
        settings.soundEnabled,
        settings.soundVolume,
        settings.soundEffects.move
      );

      const nextEval = evaluateBoard(nextBoard, settings.variant);
      if (nextEval.status !== 'playing') {
        recordCompletedMatch(nextEval, nextHistory, activeRoundId);
        return;
      }

      setCurrentPlayer('p1');
    }, delayMs);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
      setIsAiThinking(false);
    };
  }, [
    board,
    currentPlayer,
    evaluation.status,
    moveHistory,
    oQueue,
    p2Symbol,
    recordCompletedMatch,
    settings.difficulty,
    settings.mode,
    settings.soundEnabled,
    settings.soundEffects.move,
    settings.soundVolume,
    settings.variant,
    xQueue,
  ]);

  // Undo Move Handler (fully Bolt-safe since board & queues derive from moveHistory)
  const handleUndo = useCallback(() => {
    if (evaluation.status !== 'playing' || moveHistory.length === 0) {
      return;
    }

    clearAiTimer();
    playButtonClickSound(
      settings.soundEnabled,
      settings.soundVolume,
      settings.soundEffects.click
    );

    if (settings.mode === 'ai') {
      const stepsToPop =
        moveHistory[moveHistory.length - 1].player === 'p2' &&
        moveHistory.length >= 2
          ? 2
          : 1;
      const nextHistory = moveHistory.slice(0, moveHistory.length - stepsToPop);
      setMoveHistory(nextHistory);
      setCurrentPlayer('p1');
      return;
    }

    const lastMove = moveHistory[moveHistory.length - 1];
    setMoveHistory(moveHistory.slice(0, -1));
    setCurrentPlayer(lastMove.player);
  }, [
    clearAiTimer,
    evaluation.status,
    moveHistory,
    settings.mode,
    settings.soundEnabled,
    settings.soundVolume,
    settings.soundEffects.click,
  ]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<GameSettings>, resetActiveBoard = false) => {
      setSettings((prev) => {
        const nextSync = patch.themeAudioSync ?? prev.themeAudioSync;
        const shouldApplyThemeAudio =
          patch.theme !== undefined &&
          patch.theme !== prev.theme &&
          nextSync &&
          patch.soundEffects === undefined;

        const nextEffects = shouldApplyThemeAudio
          ? getThemeSoundPreset(patch.theme!)
          : patch.soundEffects ?? prev.soundEffects;

        if (shouldApplyThemeAudio) {
          playGameStartSound(
            patch.soundEnabled ?? prev.soundEnabled,
            patch.soundVolume ?? prev.soundVolume,
            nextEffects.start
          );
        }

        return {
          ...prev,
          ...patch,
          soundEffects: nextEffects,
        };
      });
      if (resetActiveBoard) {
        clearAiTimer();
        roundIdRef.current += 1;
        recordedRoundIdRef.current = null;
        setLastCompletedMatch(null);
        setMoveHistory([]);
        resetSeriesCounters();
        setRoundStarter('p1');
        setCurrentPlayer('p1');
      }
    },
    [clearAiTimer, resetSeriesCounters]
  );

  // Global keyboard shortcuts on the Game tab
  useEffect(() => {
    if (activeTab !== 'game' || replayMatch !== null) return;

    const handleGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        handleCellClick(idx);
      } else if (e.key.toLowerCase() === 'u') {
        handleUndo();
      } else if (e.key.toLowerCase() === 'r') {
        handleRestartClick();
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [activeTab, handleCellClick, handleRestartClick, handleUndo, replayMatch]);

  const p1Won =
    evaluation.status === 'won' && evaluation.winnerSymbol === p1Symbol;
  const p2Won =
    evaluation.status === 'won' && evaluation.winnerSymbol === p2Symbol;
  const confettiActive =
    settings.animationsEnabled &&
    evaluation.status === 'won' &&
    !(settings.mode === 'ai' && p2Won);

  const turnHeadline = (() => {
    if (seriesWinner === 'p1') {
      return `${p1Name} Wins Series!`;
    }
    if (seriesWinner === 'p2') {
      return `${p2Label} Wins Series!`;
    }
    if (evaluation.status === 'won') {
      return p1Won ? `${p1Name} Wins` : `${p2Label} Wins`;
    }
    if (evaluation.status === 'draw') {
      return 'Match Drawn';
    }
    if (isAiThinking) {
      return `${p2Label} is thinking...`;
    }
    return currentPlayer === 'p1'
      ? `${p1Name}'s Turn`
      : `${p2Label}'s Turn`;
  })();

  const primaryActionLabel = (() => {
    if (settings.seriesFormat > 1) {
      if (seriesWinner !== null) return 'New Series';
      if (evaluation.status !== 'playing') return 'Next Game';
      return 'New Series';
    }
    return evaluation.status === 'playing' ? 'New Game' : 'Play Again';
  })();

  const turnMetaLabel =
    settings.variant === 'bolt'
      ? `Bolt · Move ${moveHistory.length}`
      : `Move ${moveHistory.length}/9`;

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />

      <ConfettiCanvas
        active={confettiActive}
        colors={[settings.xColor, settings.oColor, '#34D399', '#FBBF24']}
      />

      {/* Top Navigation Bar */}
      <header className="top-bar">
        <div className="top-bar-inner">
          <button
            type="button"
            className="brand-link"
            onClick={() => setActiveTab('game')}
          >
            <GameLogo size={32} />
            <span className="brand-name">TicTocToe</span>
          </button>

          <nav className="top-nav" aria-label="Main navigation">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'game' ? 'is-active' : ''}`}
              onClick={() => {
                playButtonClickSound(
                  settings.soundEnabled,
                  settings.soundVolume,
                  settings.soundEffects.click
                );
                setActiveTab('game');
              }}
            >
              <span>Play</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'stats' ? 'is-active' : ''}`}
              onClick={() => {
                playButtonClickSound(
                  settings.soundEnabled,
                  settings.soundVolume,
                  settings.soundEffects.click
                );
                setActiveTab('stats');
              }}
            >
              <span>Statistics</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'settings' ? 'is-active' : ''}`}
              onClick={() => {
                playButtonClickSound(
                  settings.soundEnabled,
                  settings.soundVolume,
                  settings.soundEffects.click
                );
                setActiveTab('settings');
              }}
            >
              <span>Settings</span>
            </button>
          </nav>

          <div className="top-actions">
            <button
              type="button"
              className="icon-action-btn"
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              title={settings.soundEnabled ? 'Sound On' : 'Sound Off'}
              onClick={() =>
                handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
              }
            >
              {settings.soundEnabled ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M11 5L6 9H2V15H6L11 19V5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5M18.5 5.5C21.3 8.3 21.3 15.7 18.5 18.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M11 5L6 9H2V15H6L11 19V5Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M22 9L16 15M16 9L22 15"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              <span className="nav-label-optional">
                {settings.soundEnabled ? 'Sound' : 'Muted'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'game' && (
          <div className="arena-layout view-fade-in">
            {/* Left Column: Players */}
            <div className="arena-column-side arena-column-left">
              <div className="players-mobile-pair">
                <PlayerCard
                  name={p1Name}
                  subtitle={settings.mode === 'ai' ? 'Human' : 'Local Player'}
                  symbol={p1Symbol}
                  symbolColor={p1Color}
                  avatar={settings.player1Avatar}
                  score={sessionP1Wins}
                  isActiveTurn={
                    evaluation.status === 'playing' && currentPlayer === 'p1'
                  }
                  isWinner={p1Won}
                />

                <PlayerCard
                  name={p2Label}
                  subtitle={
                    settings.mode === 'ai' ? 'Automated Bot' : 'Local Player'
                  }
                  symbol={p2Symbol}
                  symbolColor={p2Color}
                  avatar={
                    settings.mode === 'ai' ? 'cpu' : settings.player2Avatar
                  }
                  score={sessionP2Wins}
                  isActiveTurn={
                    evaluation.status === 'playing' && currentPlayer === 'p2'
                  }
                  isWinner={p2Won}
                />
              </div>
            </div>

            {/* Center Column: Mode Bar, Variant/Series Controls, Turn Status, 3x3 Board, Actions */}
            <div className="arena-column-center">
              <div className="mode-toolbar">
                <div className="segmented-group" role="group" aria-label="Game mode">
                  <button
                    type="button"
                    className={`segmented-btn ${
                      settings.mode === 'ai' ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      if (settings.mode !== 'ai') {
                        playButtonClickSound(
                          settings.soundEnabled,
                          settings.soundVolume,
                          settings.soundEffects.click
                        );
                        handleUpdateSettings({ mode: 'ai' }, true);
                      }
                    }}
                  >
                    vs AI
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      settings.mode === 'local' ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      if (settings.mode !== 'local') {
                        playButtonClickSound(
                          settings.soundEnabled,
                          settings.soundVolume,
                          settings.soundEffects.click
                        );
                        handleUpdateSettings({ mode: 'local' }, true);
                      }
                    }}
                  >
                    Local 2P
                  </button>
                </div>

                <div className="segmented-group" role="group" aria-label="Rule variant">
                  <button
                    type="button"
                    className={`segmented-btn ${
                      settings.variant === 'classic' ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      if (settings.variant !== 'classic') {
                        playButtonClickSound(
                          settings.soundEnabled,
                          settings.soundVolume,
                          settings.soundEffects.click
                        );
                        handleUpdateSettings({ variant: 'classic' }, true);
                      }
                    }}
                  >
                    Classic
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      settings.variant === 'bolt' ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      if (settings.variant !== 'bolt') {
                        playButtonClickSound(
                          settings.soundEnabled,
                          settings.soundVolume,
                          settings.soundEffects.click
                        );
                        handleUpdateSettings({ variant: 'bolt' }, true);
                      }
                    }}
                  >
                    Bolt
                  </button>
                </div>

                <select
                  aria-label="Series format"
                  className="difficulty-select"
                  value={settings.seriesFormat}
                  onChange={(e) => {
                    playButtonClickSound(
                      settings.soundEnabled,
                      settings.soundVolume,
                      settings.soundEffects.click
                    );
                    handleUpdateSettings(
                      { seriesFormat: Number(e.target.value) as SeriesFormat },
                      true
                    );
                  }}
                >
                  <option value={1}>Single</option>
                  <option value={3}>Best of 3</option>
                  <option value={5}>Best of 5</option>
                </select>

                {settings.mode === 'ai' && (
                  <select
                    aria-label="AI Difficulty"
                    className="difficulty-select"
                    value={settings.difficulty}
                    onChange={(e) => {
                      playButtonClickSound(
                        settings.soundEnabled,
                        settings.soundVolume,
                        settings.soundEffects.click
                      );
                      handleUpdateSettings(
                        { difficulty: e.target.value as AIDifficulty },
                        true
                      );
                    }}
                  >
                    <option value="easy">Easy AI</option>
                    <option value="medium">Medium AI</option>
                    <option value="hard">Hard AI</option>
                    <option value="unbeatable">Unbeatable AI</option>
                  </select>
                )}
              </div>

              {settings.seriesFormat > 1 && (
                <div className="series-bar" aria-label={`Best of ${settings.seriesFormat} series tracker`}>
                  <div className="series-side">
                    <span className="series-player-name">{p1Name}</span>
                    <div className="series-pips" aria-label={`${p1Name} ${seriesP1Wins} of ${seriesTargetWins} wins`}>
                      {Array.from({ length: seriesTargetWins }).map((_, idx) => (
                        <span
                          key={`p1-pip-${idx}`}
                          className={`series-pip ${
                            idx < seriesP1Wins ? 'is-filled' : ''
                          }`}
                          style={
                            idx < seriesP1Wins
                              ? { backgroundColor: p1Color, borderColor: p1Color }
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <span className="series-center-label font-mono-nums">
                    {seriesWinner
                      ? 'SERIES FINAL'
                      : `BO${settings.seriesFormat} · G${seriesGameNumber}`}
                  </span>

                  <div className="series-side series-side-right">
                    <div className="series-pips" aria-label={`${p2Label} ${seriesP2Wins} of ${seriesTargetWins} wins`}>
                      {Array.from({ length: seriesTargetWins }).map((_, idx) => (
                        <span
                          key={`p2-pip-${idx}`}
                          className={`series-pip ${
                            idx < seriesP2Wins ? 'is-filled' : ''
                          }`}
                          style={
                            idx < seriesP2Wins
                              ? { backgroundColor: p2Color, borderColor: p2Color }
                              : undefined
                          }
                        />
                      ))}
                    </div>
                    <span className="series-player-name">{p2Label}</span>
                  </div>
                </div>
              )}

              <div
                className={`turn-banner ${
                  evaluation.status === 'won' ? 'is-won' : ''
                }`}
                role="status"
                aria-live="polite"
              >
                <div className="turn-banner-main">
                  {evaluation.status !== 'draw' && (
                    <SymbolIcon
                      symbol={
                        evaluation.status === 'won' && evaluation.winnerSymbol
                          ? evaluation.winnerSymbol
                          : currentTurnSymbol
                      }
                      color={
                        evaluation.status === 'won' && evaluation.winnerSymbol
                          ? evaluation.winnerSymbol === 'X'
                            ? settings.xColor
                            : settings.oColor
                          : currentTurnSymbol === 'X'
                          ? settings.xColor
                          : settings.oColor
                      }
                      size={24}
                      glow={false}
                    />
                  )}
                  <span className="turn-headline">{turnHeadline}</span>
                </div>
                <span className="turn-meta font-mono-nums">
                  {turnMetaLabel}
                </span>
              </div>

              {settings.variant === 'bolt' && evaluation.status === 'playing' && (
                <p className="bolt-hint">
                  {expiringCellIndex !== null
                    ? 'Fading OUT mark vanishes when this turn places a 4th mark.'
                    : 'Each player keeps up to 3 marks on the board — zero draws.'}
                </p>
              )}

              <Board
                board={board}
                currentTurnSymbol={currentTurnSymbol}
                winningCells={evaluation.winningCells}
                winLineIndex={evaluation.winLineIndex}
                winnerSymbol={evaluation.winnerSymbol}
                expiringCellIndex={expiringCellIndex}
                lastMoveIndex={lastMoveIndex}
                isDisabled={
                  evaluation.status !== 'playing' ||
                  isAiThinking ||
                  (settings.mode === 'ai' && currentPlayer === 'p2')
                }
                animationsEnabled={settings.animationsEnabled}
                xColor={settings.xColor}
                oColor={settings.oColor}
                onCellClick={handleCellClick}
              />

              <div className="board-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={
                    evaluation.status !== 'playing' ||
                    moveHistory.length === 0 ||
                    isAiThinking
                  }
                  onClick={handleUndo}
                >
                  Undo
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleRestartClick}
                >
                  Restart
                </button>

                {evaluation.status !== 'playing' && lastCompletedMatch && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      playButtonClickSound(
                        settings.soundEnabled,
                        settings.soundVolume,
                        settings.soundEffects.click
                      );
                      setReplayMatch(lastCompletedMatch);
                    }}
                  >
                    Replay
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    startNewGame(
                      settings.seriesFormat > 1 && evaluation.status === 'playing'
                    )
                  }
                >
                  {primaryActionLabel}
                </button>
              </div>
            </div>

            {/* Right Column: Telemetry & Turn Log */}
            <div className="arena-column-right">
              <ScoreBoard
                sessionDraws={sessionDraws}
                sessionMatches={sessionMatches}
                stats={stats}
                moveHistory={moveHistory}
                player1Name={p1Name}
                player2Label={p2Label}
              />
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <StatisticsView
            stats={stats}
            player1Name={p1Name}
            player2Name={settings.player2Name.trim() || 'Player 2'}
            onReplayMatch={(match) => {
              playButtonClickSound(
                settings.soundEnabled,
                settings.soundVolume,
                settings.soundEffects.click
              );
              setReplayMatch(match);
            }}
            onResetStats={() => {
              playButtonClickSound(
                settings.soundEnabled,
                settings.soundVolume,
                settings.soundEffects.click
              );
              setStats(DEFAULT_STATS);
              setLastCompletedMatch(null);
              setSessionP1Wins(0);
              setSessionP2Wins(0);
              setSessionDraws(0);
              setSessionMatches(0);
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetStats={() => {
              playButtonClickSound(
                settings.soundEnabled,
                settings.soundVolume,
                settings.soundEffects.click
              );
              setStats(DEFAULT_STATS);
              setLastCompletedMatch(null);
              setSessionP1Wins(0);
              setSessionP2Wins(0);
              setSessionDraws(0);
              setSessionMatches(0);
            }}
          />
        )}
      </main>

      <MatchReplayModal
        match={replayMatch}
        xColor={settings.xColor}
        oColor={settings.oColor}
        animationsEnabled={settings.animationsEnabled}
        onClose={() => setReplayMatch(null)}
      />

      <ConfirmDialog
        open={confirmRestartOpen}
        title="Restart Current Match?"
        message="This will clear the current board without counting an unfinished game in your statistics."
        confirmLabel="Restart"
        onConfirm={() => {
          setConfirmRestartOpen(false);
          restartCurrentMatch();
        }}
        onCancel={() => setConfirmRestartOpen(false)}
      />
    </div>
  );
}

export default App;
