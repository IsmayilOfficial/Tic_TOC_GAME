import React, { useRef } from 'react';
import { WIN_LINE_COORDS } from '../engine/gameLogic';
import { BoardState, PlayerSymbol } from '../types/game';
import { SymbolIcon } from './SymbolIcon';

interface BoardProps {
  board: BoardState;
  currentTurnSymbol: PlayerSymbol;
  winningCells: readonly [number, number, number] | null;
  winLineIndex: number | null;
  winnerSymbol: PlayerSymbol | null;
  isDisabled: boolean;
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
  isDisabled,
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
          const isWinningCell =
            winningCells !== null && winningCells.includes(index);
          const isDimmed = winningCells !== null && !isWinningCell;
          const cellOccupied = cell !== null;
          const cellColor = cell === 'X' ? xColor : oColor;
          const ghostColor = currentTurnSymbol === 'X' ? xColor : oColor;
          const row = Math.floor(index / 3) + 1;
          const col = (index % 3) + 1;

          return (
            <button
              key={index}
              ref={(el) => {
                cellRefs.current[index] = el;
              }}
              type="button"
              role="gridcell"
              disabled={isDisabled || cellOccupied}
              className={`board-cell ${isWinningCell ? 'is-winning-cell' : ''} ${
                isDimmed ? 'is-dimmed' : ''
              }`}
              aria-label={`Row ${row} Column ${col}, ${
                cell ? `marked ${cell}` : 'empty'
              }`}
              onClick={() => onCellClick(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            >
              {cell ? (
                <SymbolIcon symbol={cell} color={cellColor} size={62} />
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
            </button>
          );
        })}

        {winLine && (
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
              strokeWidth="10"
              strokeLinecap="round"
              className="win-line-path"
              style={{
                filter: `drop-shadow(0 0 12px ${winColor})`,
              }}
            />
          </svg>
        )}
      </div>
    </div>
  );
};
