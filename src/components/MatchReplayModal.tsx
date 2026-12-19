import React, { useEffect, useMemo, useState } from 'react';
import {
  deriveSnapshotFromHistory,
  evaluateBoard,
  formatCellLabel,
  getExpiringCellIndex,
  getOppositeSymbol,
} from '../engine/gameLogic';
import { MatchRecord } from '../types/game';
import { Board } from './Board';

interface MatchReplayModalProps {
  match: MatchRecord | null;
  xColor: string;
  oColor: string;
  animationsEnabled: boolean;
  onClose: () => void;
}

export const MatchReplayModal: React.FC<MatchReplayModalProps> = ({
  match,
  xColor,
  oColor,
  animationsEnabled,
  onClose,
}) => {
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const moves = useMemo(() => match?.moves ?? [], [match]);
  const variant = match?.variant ?? 'classic';
  const totalSteps = moves.length;

  useEffect(() => {
    if (!match) return;
    setStep(0);
    setIsPlaying(moves.length > 0);
  }, [match, moves.length]);

  useEffect(() => {
    if (!match) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setIsPlaying(false);
        setStep((s) => Math.min(totalSteps, s + 1));
      }
      if (e.key === 'ArrowLeft') {
        setIsPlaying(false);
        setStep((s) => Math.max(0, s - 1));
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (step >= totalSteps) {
            setStep(0);
            return true;
          }
          return !p;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [match, onClose, step, totalSteps]);

  useEffect(() => {
    if (!match || !isPlaying) return;
    if (step >= totalSteps) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => {
        const next = Math.min(totalSteps, s + 1);
        if (next >= totalSteps) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 680);
    return () => window.clearTimeout(timer);
  }, [isPlaying, match, step, totalSteps]);

  if (!match) return null;

  const visibleMoves = moves.slice(0, step);
  const { board, xQueue, oQueue } = deriveSnapshotFromHistory(
    visibleMoves,
    variant
  );
  const evalResult = evaluateBoard(board, variant);
  const activeMove = step > 0 ? visibleMoves[step - 1] : null;
  const fallbackStartSymbol = match.p1Symbol ?? 'X';
  const nextTurnSymbol = activeMove
    ? getOppositeSymbol(activeMove.symbol)
    : moves[0]?.symbol ?? fallbackStartSymbol;
  const expiringIndex = getExpiringCellIndex(
    xQueue,
    oQueue,
    nextTurnSymbol,
    variant,
    evalResult.status === 'playing'
  );

  const caption = (() => {
    if (!activeMove) {
      return `Opening board · ${match.p1Name} vs ${match.p2Name}`;
    }
    const actor = activeMove.player === 'p1' ? match.p1Name : match.p2Name;
    const base = `Move ${step}/${totalSteps}: ${actor} placed ${activeMove.symbol} at ${formatCellLabel(activeMove.index)}`;
    if (activeMove.vanishedIndex !== undefined) {
      return `${base} · oldest ${activeMove.symbol} vanished at ${formatCellLabel(activeMove.vanishedIndex)}`;
    }
    return base;
  })();

  const outcomeSummary =
    match.winnerRole === 'draw'
      ? 'Match Drawn'
      : `${match.winnerName} won (${match.winnerSymbol})`;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="replay-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-card replay-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="replay-header">
          <div>
            <h2 id="replay-modal-title" className="modal-title" style={{ marginBottom: 2 }}>
              Match Replay
            </h2>
            <p className="replay-subtitle">
              {match.p1Name} vs {match.p2Name} ·{' '}
              {variant === 'bolt' ? 'Bolt Twist' : 'Classic'}
              {match.seriesFormat && match.seriesFormat > 1
                ? ` · Bo${match.seriesFormat}`
                : ''}{' '}
              · {outcomeSummary}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary replay-close-btn"
            onClick={onClose}
            aria-label="Close replay"
          >
            Close
          </button>
        </div>

        <div className="replay-board-wrap">
          <Board
            board={board}
            currentTurnSymbol={nextTurnSymbol}
            winningCells={evalResult.winningCells}
            winLineIndex={evalResult.winLineIndex}
            winnerSymbol={evalResult.winnerSymbol}
            expiringCellIndex={expiringIndex}
            lastMoveIndex={activeMove?.index ?? null}
            isDisabled
            animationsEnabled={animationsEnabled}
            xColor={xColor}
            oColor={oColor}
            onCellClick={() => {}}
          />
        </div>

        <div className="replay-caption font-mono-nums" role="status" aria-live="polite">
          {caption}
        </div>

        <div className="replay-scrubber-wrap">
          <input
            type="range"
            className="replay-scrubber"
            min={0}
            max={totalSteps}
            value={step}
            aria-label="Replay move timeline"
            onChange={(e) => {
              setIsPlaying(false);
              setStep(Number(e.target.value));
            }}
          />
        </div>

        <div className="replay-controls">
          <button
            type="button"
            className="btn btn-secondary replay-ctrl-btn"
            disabled={step === 0}
            aria-label="First move"
            onClick={() => {
              setIsPlaying(false);
              setStep(0);
            }}
          >
            |◀
          </button>
          <button
            type="button"
            className="btn btn-secondary replay-ctrl-btn"
            disabled={step === 0}
            aria-label="Previous move"
            onClick={() => {
              setIsPlaying(false);
              setStep((s) => Math.max(0, s - 1));
            }}
          >
            ◀
          </button>
          <button
            type="button"
            className="btn btn-primary replay-play-btn"
            disabled={totalSteps === 0}
            onClick={() => {
              if (step >= totalSteps) {
                setStep(0);
                setIsPlaying(true);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
          >
            {isPlaying ? 'Pause' : step >= totalSteps ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            className="btn btn-secondary replay-ctrl-btn"
            disabled={step >= totalSteps}
            aria-label="Next move"
            onClick={() => {
              setIsPlaying(false);
              setStep((s) => Math.min(totalSteps, s + 1));
            }}
          >
            ▶
          </button>
          <button
            type="button"
            className="btn btn-secondary replay-ctrl-btn"
            disabled={step >= totalSteps}
            aria-label="Last move"
            onClick={() => {
              setIsPlaying(false);
              setStep(totalSteps);
            }}
          >
            ▶|
          </button>
        </div>
      </div>
    </div>
  );
};
