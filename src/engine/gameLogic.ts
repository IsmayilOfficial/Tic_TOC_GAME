import {
  BoardState,
  GameVariant,
  MoveRecord,
  PlayerSymbol,
  WinEvaluation,
} from '../types/game';

export const BOLT_MAX_MARKS = 3;

export const WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], // Row 0
  [3, 4, 5], // Row 1
  [6, 7, 8], // Row 2
  [0, 3, 6], // Col 0
  [1, 4, 7], // Col 1
  [2, 5, 8], // Col 2
  [0, 4, 8], // Diag TL-BR
  [2, 4, 6], // Diag TR-BL
];

// Coordinates mapped to a 300x300 SVG overlay covering the 3x3 grid
export const WIN_LINE_COORDS: readonly {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}[] = [
  { x1: 22, y1: 48, x2: 278, y2: 48 },
  { x1: 22, y1: 150, x2: 278, y2: 150 },
  { x1: 22, y1: 252, x2: 278, y2: 252 },
  { x1: 48, y1: 22, x2: 48, y2: 278 },
  { x1: 150, y1: 22, x2: 150, y2: 278 },
  { x1: 252, y1: 22, x2: 252, y2: 278 },
  { x1: 26, y1: 26, x2: 274, y2: 274 },
  { x1: 274, y1: 26, x2: 26, y2: 274 },
];

export function createEmptyBoard(): BoardState {
  return Array<PlayerSymbol | null>(9).fill(null);
}

export function getOppositeSymbol(symbol: PlayerSymbol): PlayerSymbol {
  return symbol === 'X' ? 'O' : 'X';
}

export function getAvailableMoves(board: BoardState): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) {
      moves.push(i);
    }
  }
  return moves;
}

export function evaluateBoard(
  board: BoardState,
  variant: GameVariant = 'classic'
): WinEvaluation {
  for (let i = 0; i < WIN_LINES.length; i++) {
    const line = WIN_LINES[i];
    const [a, b, c] = line;
    const cellA = board[a];
    if (cellA !== null && cellA === board[b] && cellA === board[c]) {
      return {
        status: 'won',
        winnerSymbol: cellA,
        winLineIndex: i,
        winningCells: line,
      };
    }
  }

  // Bolt mode never ends in a draw because oldest marks vanish after 3 per player
  if (variant === 'classic' && board.every((cell) => cell !== null)) {
    return {
      status: 'draw',
      winnerSymbol: null,
      winLineIndex: null,
      winningCells: null,
    };
  }

  return {
    status: 'playing',
    winnerSymbol: null,
    winLineIndex: null,
    winningCells: null,
  };
}

export interface BoltSnapshot {
  board: BoardState;
  xQueue: number[];
  oQueue: number[];
}

export function deriveSnapshotFromHistory(
  history: readonly MoveRecord[],
  variant: GameVariant
): BoltSnapshot {
  const board = createEmptyBoard();
  const xQueue: number[] = [];
  const oQueue: number[] = [];

  for (const move of history) {
    if (variant === 'bolt') {
      const queue = move.symbol === 'X' ? xQueue : oQueue;
      if (queue.length >= BOLT_MAX_MARKS) {
        const oldest = queue.shift()!;
        board[oldest] = null;
      }
      queue.push(move.index);
    }
    board[move.index] = move.symbol;
  }

  return { board, xQueue, oQueue };
}

export function getExpiringCellIndex(
  xQueue: readonly number[],
  oQueue: readonly number[],
  currentTurnSymbol: PlayerSymbol,
  variant: GameVariant,
  isPlaying: boolean
): number | null {
  if (variant !== 'bolt' || !isPlaying) {
    return null;
  }
  const activeQueue = currentTurnSymbol === 'X' ? xQueue : oQueue;
  return activeQueue.length >= BOLT_MAX_MARKS ? activeQueue[0] : null;
}

export function getWillVanishIndex(
  xQueue: readonly number[],
  oQueue: readonly number[],
  symbol: PlayerSymbol,
  variant: GameVariant
): number | undefined {
  if (variant !== 'bolt') return undefined;
  const queue = symbol === 'X' ? xQueue : oQueue;
  return queue.length >= BOLT_MAX_MARKS ? queue[0] : undefined;
}

export function formatCellLabel(index: number): string {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  return `R${row}·C${col}`;
}
