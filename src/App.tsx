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
import { PlayerCard } from './components/PlayerCard';
import { ScoreBoard } from './components/ScoreBoard';
import { SettingsView } from './components/SettingsView';
import { StatisticsView } from './components/StatisticsView';
import { SymbolIcon } from './components/SymbolIcon';
import { selectAIMove } from './engine/aiEngine';
import {
  createEmptyBoard,
  evaluateBoard,
  getOppositeSymbol,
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
  BoardState,
  GameSettings,
  GameStats,
  MatchRecord,
  MoveRecord,
  WinEvaluation,
} from './types/game';

export function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [activeTab, setActiveTab] = useState<AppTab>('game');

  // Match & session state
  const [board, setBoard] = useState<BoardState>(() => createEmptyBoard());
  const [roundStarter, setRoundStarter] = useState<'p1' | 'p2'>('p1');
  const [currentPlayer, setCurrentPlayer] = useState<'p1' | 'p2'>('p1');
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Session counters (cleanly track current play session without double-counting)
  const [sessionP1Wins, setSessionP1Wins] = useState(0);
  const [sessionP2Wins, setSessionP2Wins] = useState(0);
  const [sessionDraws, setSessionDraws] = useState(0);
  const [sessionMatches, setSessionMatches] = useState(0);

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

  const evaluation: WinEvaluation = useMemo(() => evaluateBoard(board), [board]);
  const currentTurnSymbol = currentPlayer === 'p1' ? p1Symbol : p2Symbol;

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setIsAiThinking(false);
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
      totalMoves: number,
      roundId: number
    ) => {
      if (recordedRoundIdRef.current === roundId) {
        return;
      }
      recordedRoundIdRef.current = roundId;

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
        } else {
          setSessionP2Wins((s) => s + 1);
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
          difficulty: settings.mode === 'ai' ? settings.difficulty : undefined,
          winnerRole,
          winnerName,
          winnerSymbol: result.winnerSymbol,
          p1Name,
          p2Name: p2Label,
          movesCount: totalMoves,
        };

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
          difficulty: settings.mode === 'ai' ? settings.difficulty : undefined,
          winnerRole: 'draw',
          winnerName: 'Draw',
          winnerSymbol: null,
          p1Name,
          p2Name: p2Label,
          movesCount: totalMoves,
        };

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
      settings.difficulty,
      settings.mode,
      settings.soundEnabled,
      settings.soundVolume,
      settings.soundEffects,
    ]
  );

  // Start a fresh match (advances starter if alternating rule is active)
  const startNewGame = useCallback(
    (forceP1Start = false) => {
      clearAiTimer();
      roundIdRef.current += 1;
      recordedRoundIdRef.current = null;

      const nextStarter: 'p1' | 'p2' =
        forceP1Start || settings.startingRule === 'p1'
          ? 'p1'
          : roundStarter === 'p1'
          ? 'p2'
          : 'p1';

      setBoard(createEmptyBoard());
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
      roundStarter,
      settings.soundEnabled,
      settings.soundVolume,
      settings.soundEffects.start,
      settings.startingRule,
    ]
  );

  // Restart current match from move 0 keeping the same roundStarter
  const restartCurrentMatch = useCallback(() => {
    clearAiTimer();
    roundIdRef.current += 1;
    recordedRoundIdRef.current = null;

    setBoard(createEmptyBoard());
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
      const nextBoard = [...board];
      nextBoard[index] = symbolToPlace;

      const nextHistory: MoveRecord[] = [
        ...moveHistory,
        {
          index,
          symbol: symbolToPlace,
          player: currentPlayer,
          moveNumber: moveHistory.length + 1,
        },
      ];

      setBoard(nextBoard);
      setMoveHistory(nextHistory);
      playMoveSound(
        symbolToPlace,
        settings.soundEnabled,
        settings.soundVolume,
        settings.soundEffects.move
      );

      const nextEval = evaluateBoard(nextBoard);
      if (nextEval.status !== 'playing') {
        recordCompletedMatch(nextEval, nextHistory.length, activeRoundId);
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
      p1Symbol,
      p2Symbol,
      recordCompletedMatch,
      settings.mode,
      settings.soundEnabled,
      settings.soundVolume,
      settings.soundEffects.move,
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

      const aiMove = selectAIMove(board, p2Symbol, settings.difficulty);
      setIsAiThinking(false);

      if (aiMove === null || board[aiMove] !== null) {
        return;
      }

      const nextBoard = [...board];
      nextBoard[aiMove] = p2Symbol;

      const nextHistory: MoveRecord[] = [
        ...moveHistory,
        {
          index: aiMove,
          symbol: p2Symbol,
          player: 'p2',
          moveNumber: moveHistory.length + 1,
        },
      ];

      setBoard(nextBoard);
      setMoveHistory(nextHistory);
      playMoveSound(
        p2Symbol,
        settings.soundEnabled,
        settings.soundVolume,
        settings.soundEffects.move
      );

      const nextEval = evaluateBoard(nextBoard);
      if (nextEval.status !== 'playing') {
        recordCompletedMatch(nextEval, nextHistory.length, activeRoundId);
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
    p2Symbol,
    recordCompletedMatch,
    settings.difficulty,
    settings.mode,
    settings.soundEnabled,
    settings.soundVolume,
    settings.soundEffects.move,
  ]);

  // Undo Move Handler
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
      // Revert back to Player 1's previous move
      const stepsToPop =
        moveHistory[moveHistory.length - 1].player === 'p2' &&
        moveHistory.length >= 2
          ? 2
          : 1;
      const nextHistory = moveHistory.slice(0, moveHistory.length - stepsToPop);
      const nextBoard = createEmptyBoard();
      for (const mv of nextHistory) {
        nextBoard[mv.index] = mv.symbol;
      }
      setBoard(nextBoard);
      setMoveHistory(nextHistory);
      setCurrentPlayer('p1');
      return;
    }

    const lastMove = moveHistory[moveHistory.length - 1];
    const nextHistory = moveHistory.slice(0, -1);
    const nextBoard = [...board];
    nextBoard[lastMove.index] = null;
    setBoard(nextBoard);
    setMoveHistory(nextHistory);
    setCurrentPlayer(lastMove.player);
  }, [
    board,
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
        setBoard(createEmptyBoard());
        setMoveHistory([]);
        setRoundStarter('p1');
        setCurrentPlayer('p1');
      }
    },
    [clearAiTimer]
  );

  // Global keyboard shortcuts on the Game tab
  useEffect(() => {
    if (activeTab !== 'game') return;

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
  }, [activeTab, handleCellClick, handleRestartClick, handleUndo]);

  const p1Won =
    evaluation.status === 'won' && evaluation.winnerSymbol === p1Symbol;
  const p2Won =
    evaluation.status === 'won' && evaluation.winnerSymbol === p2Symbol;
  const confettiActive =
    settings.animationsEnabled &&
    evaluation.status === 'won' &&
    !(settings.mode === 'ai' && p2Won);

  const turnHeadline = (() => {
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

            {/* Center Column: Mode Bar, Turn Status, 3x3 Board, Actions */}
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

                {settings.mode === 'ai' ? (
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
                ) : (
                  <span className="turn-meta">Pass & Play</span>
                )}
              </div>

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
                  Move {moveHistory.length}/9
                </span>
              </div>

              <Board
                board={board}
                currentTurnSymbol={currentTurnSymbol}
                winningCells={evaluation.winningCells}
                winLineIndex={evaluation.winLineIndex}
                winnerSymbol={evaluation.winnerSymbol}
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

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => startNewGame(false)}
                >
                  {evaluation.status === 'playing' ? 'New Game' : 'Play Again'}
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
            onResetStats={() => {
              playButtonClickSound(
                settings.soundEnabled,
                settings.soundVolume,
                settings.soundEffects.click
              );
              setStats(DEFAULT_STATS);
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
              setSessionP1Wins(0);
              setSessionP2Wins(0);
              setSessionDraws(0);
              setSessionMatches(0);
            }}
          />
        )}
      </main>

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
