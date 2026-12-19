import React, { useRef } from 'react';
import { WIN_LINE_COORDS } from '../engine/gameLogic';
import { BoardState, PlayerSymbol } from '../types/game';
import { SymbolIcon } from './SymbolIcon';
import { WinLineParticles } from './WinLineParticles';

interface BoardProps {
  board: BoardState;
  currentTurnSymbol: PlayerSymbol;
  winningCells: readonly [number, number, number] | null;
  winLineIndex: number | null;
  winnerSymbol: PlayerSymbol | null;
  expiringCellIndex?: number | null;
  lastMoveIndex?: number | null;
  isDisabled: boolean;
  animationsEnabled?: boolean;
  xColor: string;
  oColor: string;
  onCellClick: (index: number) => void;
}

export const Board: React.FC<BoardProps> = ({
  board,
  currentTurnSymbol,
  winningCells,
  winLineIndex,
  winnerSymbol,
  expiringCellIndex = null,
  lastMoveIndex = null,
  isDisabled,
  animationsEnabled = true,
  xColor,
  oColor,
  onCellClick,
}) => {
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    let nextIndex: number | null = null;

    switch (e.key) {
      case 'ArrowRight':
        nextIndex = row * 3 + ((col + 1) % 3);
        break;
      case 'ArrowLeft':
        nextIndex = row * 3 + ((col + 2) % 3);
        break;
      case 'ArrowDown':
        nextIndex = ((row + 1) % 3) * 3 + col;
        break;
      case 'ArrowUp':
        nextIndex = ((row + 2) % 3) * 3 + col;
        break;
      default:
        break;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      cellRefs.current[nextIndex]?.focus();
    }
  };

  const winLine = winLineIndex !== null ? WIN_LINE_COORDS[winLineIndex] : null;
  const winColor =
    winnerSymbol === 'X' ? xColor : winnerSymbol === 'O' ? oColor : '#22D3EE';

  return (
    <div className="board-frame">
      <div className="board-grid" role="grid" aria-label="Tic-Tac-Toe Board">
        {board.map((cell, index) => {
          const winOrder =
            winningCells !== null ? winningCells.indexOf(index) : -1;
          const isWinningCell = winOrder !== -1;
          const isDimmed = winningCells !== null && !isWinningCell;
          const isExpiring =
            !isWinningCell && cell !== null && expiringCellIndex === index;
          const isLastMove =
            !isWinningCell && cell !== null && lastMoveIndex === index;
          const cellOccupied = cell !== null;
          const cellColor = cell === 'X' ? xColor : oColor;
          const ghostColor = currentTurnSymbol === 'X' ? xColor : oColor;
          const row = Math.floor(index / 3) + 1;
          const col = (index % 3) + 1;

          const cellStyle = isWinningCell
            ? ({
                '--win-color': winColor,
                '--win-order': winOrder,
              } as React.CSSProperties)
            : isExpiring
            ? ({
                '--expire-color': cellColor,
              } as React.CSSProperties)
            : undefined;

          return (
            <button
              key={index}
              ref={(el) => {
                cellRefs.current[index] = el;
              }}
              type="button"
              role="gridcell"
              disabled={isDisabled || cellOccupied}
              style={cellStyle}
              className={`board-cell ${isWinningCell ? 'is-winning-cell' : ''} ${
                isDimmed ? 'is-dimmed' : ''
              } ${isExpiring ? 'is-expiring-cell' : ''} ${
                isLastMove ? 'is-last-move' : ''
              }`}
              aria-label={`Row ${row} Column ${col}, ${
                cell
                  ? isExpiring
                    ? `marked ${cell}, oldest mark fading next turn`
                    : `marked ${cell}`
                  : 'empty'
              }`}
              onClick={() => onCellClick(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            >
              {cell ? (
                <div
                  className={
                    isWinningCell
                      ? 'win-symbol-pulse'
                      : isExpiring
                      ? 'expiring-symbol'
                      : undefined
                  }
                >
                  <SymbolIcon
                    symbol={cell}
                    color={cellColor}
                    size={62}
                    glow={!isExpiring}
                  />
                </div>
              ) : (
                !isDisabled && (
                  <SymbolIcon
                    symbol={currentTurnSymbol}
                    color={ghostColor}
                    size={54}
                    ghost
                    glow={false}
                  />
                )
              )}
              {isExpiring && (
                <span className="expiring-label" aria-hidden="true">
                  OUT
                </span>
              )}
            </button>
          );
        })}

        {winLine && (
          <>
            <svg
              className="win-line-overlay"
              viewBox="0 0 300 300"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line
                x1={winLine.x1}
                y1={winLine.y1}
                x2={winLine.x2}
                y2={winLine.y2}
                stroke={winColor}
                strokeWidth="20"
                strokeLinecap="round"
                className="win-line-glow"
              />
              <line
                x1={winLine.x1}
                y1={winLine.y1}
                x2={winLine.x2}
                y2={winLine.y2}
                stroke={winColor}
                strokeWidth="9"
                strokeLinecap="round"
                className="win-line-path"
                style={{
                  filter: `drop-shadow(0 0 12px ${winColor})`,
                }}
              />
              <line
                x1={winLine.x1}
                y1={winLine.y1}
                x2={winLine.x2}
                y2={winLine.y2}
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                className="win-line-core"
              />
            </svg>
            <WinLineParticles
              x1={winLine.x1}
              y1={winLine.y1}
              x2={winLine.x2}
              y2={winLine.y2}
              color={winColor}
              enabled={animationsEnabled}
            />
          </>
        )}
      </div>
    </div>
  );
};
