import { AIDifficulty, BoardState, PlayerSymbol } from '../types/game';
import {
  evaluateBoard,
  getAvailableMoves,
  getOppositeSymbol,
  WIN_LINES,
} from './gameLogic';

function pickRandom<T>(items: readonly T[]): T {
  const idx = Math.floor(Math.random() * items.length);
  return items[idx];
}

function findImmediateWinningMove(
  board: BoardState,
  symbol: PlayerSymbol
): number | null {
  for (const [a, b, c] of WIN_LINES) {
    const cells = [board[a], board[b], board[c]];
    const symbolCount = cells.filter((v) => v === symbol).length;
    const emptyCount = cells.filter((v) => v === null).length;
    if (symbolCount === 2 && emptyCount === 1) {
      if (board[a] === null) return a;
      if (board[b] === null) return b;
      if (board[c] === null) return c;
    }
  }
  return null;
}

function minimax(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  aiSymbol: PlayerSymbol,
  humanSymbol: PlayerSymbol,
  alpha: number,
  beta: number
): number {
  const evaluation = evaluateBoard(board);
  if (evaluation.status === 'won') {
    return evaluation.winnerSymbol === aiSymbol ? 10 - depth : depth - 10;
  }
  if (evaluation.status === 'draw') {
    return 0;
  }

  const available = getAvailableMoves(board);

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (const move of available) {
      board[move] = aiSymbol;
      const score = minimax(
        board,
        depth + 1,
        false,
        aiSymbol,
        humanSymbol,
        alpha,
        beta
      );
      board[move] = null;
      if (score > bestScore) bestScore = score;
      if (bestScore > alpha) alpha = bestScore;
      if (beta <= alpha) break;
    }
    return bestScore;
  }

  let bestScore = Infinity;
  for (const move of available) {
    board[move] = humanSymbol;
    const score = minimax(
      board,
      depth + 1,
      true,
      aiSymbol,
      humanSymbol,
      alpha,
      beta
    );
    board[move] = null;
    if (score < bestScore) bestScore = score;
    if (bestScore < beta) beta = bestScore;
    if (beta <= alpha) break;
  }
  return bestScore;
}

function getBestMinimaxMove(
  board: BoardState,
  aiSymbol: PlayerSymbol
): number {
  const available = getAvailableMoves(board);
  if (available.length === 9) {
    return pickRandom([0, 2, 4, 6, 8]);
  }

  const humanSymbol = getOppositeSymbol(aiSymbol);
  const working = [...board];
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const move of available) {
    working[move] = aiSymbol;
    const score = minimax(
      working,
      0,
      false,
      aiSymbol,
      humanSymbol,
      -Infinity,
      Infinity
    );
    working[move] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return pickRandom(bestMoves);
}

function getStrategicFallbackMove(
  board: BoardState,
  available: number[]
): number {
  if (board[4] === null) return 4;
  const openCorners = [0, 2, 6, 8].filter((c) => board[c] === null);
  if (openCorners.length > 0) return pickRandom(openCorners);
  return pickRandom(available);
}

export function selectAIMove(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  difficulty: AIDifficulty
): number | null {
  const currentEval = evaluateBoard(board);
  if (currentEval.status !== 'playing') {
    return null;
  }

  const available = getAvailableMoves(board);
  if (available.length === 0) {
    return null;
  }

  const humanSymbol = getOppositeSymbol(aiSymbol);

  switch (difficulty) {
    case 'easy': {
      return pickRandom(available);
    }

    case 'medium': {
      // Combine strategic awareness with occasional mistakes
      if (Math.random() < 0.55) {
        const winMove = findImmediateWinningMove(board, aiSymbol);
        if (winMove !== null) return winMove;

        const blockMove = findImmediateWinningMove(board, humanSymbol);
        if (blockMove !== null) return blockMove;

        return getStrategicFallbackMove(board, available);
      }
      return pickRandom(available);
    }

    case 'hard': {
      // Always take immediate wins and block immediate losses
      const winMove = findImmediateWinningMove(board, aiSymbol);
      if (winMove !== null) return winMove;

      const blockMove = findImmediateWinningMove(board, humanSymbol);
      if (blockMove !== null) return blockMove;

      // Strong positional play with occasional non-minimax fork oversight
      if (Math.random() < 0.72) {
        return getBestMinimaxMove(board, aiSymbol);
      }
      return getStrategicFallbackMove(board, available);
    }

    case 'unbeatable': {
      return getBestMinimaxMove(board, aiSymbol);
    }
  }
}
