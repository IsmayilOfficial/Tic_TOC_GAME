import {
  AIDifficulty,
  BoardState,
  GameVariant,
  PlayerSymbol,
} from '../types/game';
import {
  BOLT_MAX_MARKS,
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
  symbol: PlayerSymbol,
  variant: GameVariant,
  queue: readonly number[]
): number | null {
  const available = getAvailableMoves(board);
  for (const move of available) {
    const vanished =
      variant === 'bolt' && queue.length >= BOLT_MAX_MARKS ? queue[0] : null;
    const saved = vanished !== null ? board[vanished] : null;
    if (vanished !== null) board[vanished] = null;
    board[move] = symbol;

    const won = evaluateBoard(board, variant).status === 'won';

    board[move] = null;
    if (vanished !== null) board[vanished] = saved;

    if (won) return move;
  }
  return null;
}

function minimaxClassic(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  aiSymbol: PlayerSymbol,
  humanSymbol: PlayerSymbol,
  alpha: number,
  beta: number
): number {
  const evaluation = evaluateBoard(board, 'classic');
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
      const score = minimaxClassic(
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
    const score = minimaxClassic(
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

function evaluateBoltHeuristic(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  humanSymbol: PlayerSymbol,
  aiQueue: readonly number[],
  humanQueue: readonly number[]
): number {
  let score = 0;

  // Prefer center slightly
  if (board[4] === aiSymbol) score += 1.2;
  else if (board[4] === humanSymbol) score -= 1.2;

  const aiOldest = aiQueue.length >= BOLT_MAX_MARKS ? aiQueue[0] : -1;
  const humanOldest = humanQueue.length >= BOLT_MAX_MARKS ? humanQueue[0] : -1;

  for (const [a, b, c] of WIN_LINES) {
    const indices = [a, b, c];
    let aiCount = 0;
    let humanCount = 0;
    let aiStable = 0;
    let humanStable = 0;

    for (const idx of indices) {
      if (board[idx] === aiSymbol) {
        aiCount++;
        if (idx !== aiOldest) aiStable++;
      } else if (board[idx] === humanSymbol) {
        humanCount++;
        if (idx !== humanOldest) humanStable++;
      }
    }

    // Immediate threat weighting (stable 2-in-a-row survives next vanish!)
    if (aiCount === 2 && humanCount === 0) {
      score += aiStable === 2 ? 4.5 : 1.5;
    } else if (humanCount === 2 && aiCount === 0) {
      score -= humanStable === 2 ? 4.5 : 1.5;
    } else if (aiCount === 1 && humanCount === 0) {
      score += 0.6;
    } else if (humanCount === 1 && aiCount === 0) {
      score -= 0.6;
    }
  }

  return score;
}

function minimaxBolt(
  board: BoardState,
  xQueue: number[],
  oQueue: number[],
  depth: number,
  maxDepth: number,
  isMaximizing: boolean,
  aiSymbol: PlayerSymbol,
  humanSymbol: PlayerSymbol,
  alpha: number,
  beta: number,
  visited: Set<string>
): number {
  const evaluation = evaluateBoard(board, 'bolt');
  if (evaluation.status === 'won') {
    return evaluation.winnerSymbol === aiSymbol ? 100 - depth : depth - 100;
  }

  if (depth >= maxDepth) {
    const aiQ = aiSymbol === 'X' ? xQueue : oQueue;
    const huQ = humanSymbol === 'X' ? xQueue : oQueue;
    return evaluateBoltHeuristic(board, aiSymbol, humanSymbol, aiQ, huQ);
  }

  const stateKey = `${isMaximizing ? 'M' : 'm'}|${xQueue.join(',')}|${oQueue.join(',')}`;
  if (visited.has(stateKey)) {
    return 0; // Avoid infinite loop evaluations
  }

  visited.add(stateKey);
  const available = getAvailableMoves(board);
  const actorSymbol = isMaximizing ? aiSymbol : humanSymbol;
  const actorQueue = actorSymbol === 'X' ? xQueue : oQueue;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (const move of available) {
      const removed =
        actorQueue.length >= BOLT_MAX_MARKS ? actorQueue.shift()! : null;
      if (removed !== null) board[removed] = null;
      actorQueue.push(move);
      board[move] = actorSymbol;

      const score = minimaxBolt(
        board,
        xQueue,
        oQueue,
        depth + 1,
        maxDepth,
        false,
        aiSymbol,
        humanSymbol,
        alpha,
        beta,
        visited
      );

      board[move] = null;
      actorQueue.pop();
      if (removed !== null) {
        actorQueue.unshift(removed);
        board[removed] = actorSymbol;
      }

      if (score > bestScore) bestScore = score;
      if (bestScore > alpha) alpha = bestScore;
      if (beta <= alpha) break;
    }
    visited.delete(stateKey);
    return bestScore;
  }

  let bestScore = Infinity;
  for (const move of available) {
    const removed =
      actorQueue.length >= BOLT_MAX_MARKS ? actorQueue.shift()! : null;
    if (removed !== null) board[removed] = null;
    actorQueue.push(move);
    board[move] = actorSymbol;

    const score = minimaxBolt(
      board,
      xQueue,
      oQueue,
      depth + 1,
      maxDepth,
      true,
      aiSymbol,
      humanSymbol,
      alpha,
      beta,
      visited
    );

    board[move] = null;
    actorQueue.pop();
    if (removed !== null) {
      actorQueue.unshift(removed);
      board[removed] = actorSymbol;
    }

    if (score < bestScore) bestScore = score;
    if (bestScore < beta) beta = bestScore;
    if (beta <= alpha) break;
  }
  visited.delete(stateKey);
  return bestScore;
}

function getBestClassicMove(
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
    const score = minimaxClassic(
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

function getBestBoltMove(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  xQueue: readonly number[],
  oQueue: readonly number[],
  maxDepth: number
): number {
  const available = getAvailableMoves(board);
  const humanSymbol = getOppositeSymbol(aiSymbol);
  const workingBoard = [...board];
  const workingX = [...xQueue];
  const workingO = [...oQueue];
  const actorQueue = aiSymbol === 'X' ? workingX : workingO;

  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const move of available) {
    const removed =
      actorQueue.length >= BOLT_MAX_MARKS ? actorQueue.shift()! : null;
    if (removed !== null) workingBoard[removed] = null;
    actorQueue.push(move);
    workingBoard[move] = aiSymbol;

    const visited = new Set<string>();
    const score = minimaxBolt(
      workingBoard,
      workingX,
      workingO,
      0,
      maxDepth,
      false,
      aiSymbol,
      humanSymbol,
      -Infinity,
      Infinity,
      visited
    );

    workingBoard[move] = null;
    actorQueue.pop();
    if (removed !== null) {
      actorQueue.unshift(removed);
      workingBoard[removed] = aiSymbol;
    }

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
  difficulty: AIDifficulty,
  variant: GameVariant = 'classic',
  xQueue: readonly number[] = [],
  oQueue: readonly number[] = []
): number | null {
  const currentEval = evaluateBoard(board, variant);
  if (currentEval.status !== 'playing') {
    return null;
  }

  const available = getAvailableMoves(board);
  if (available.length === 0) {
    return null;
  }

  const humanSymbol = getOppositeSymbol(aiSymbol);
  const aiQueue = aiSymbol === 'X' ? xQueue : oQueue;
  const humanQueue = humanSymbol === 'X' ? xQueue : oQueue;

  switch (difficulty) {
    case 'easy': {
      return pickRandom(available);
    }

    case 'medium': {
      if (Math.random() < 0.6) {
        const winMove = findImmediateWinningMove(
          board,
          aiSymbol,
          variant,
          aiQueue
        );
        if (winMove !== null) return winMove;

        const blockMove = findImmediateWinningMove(
          board,
          humanSymbol,
          variant,
          humanQueue
        );
        if (blockMove !== null) return blockMove;

        return getStrategicFallbackMove(board, available);
      }
      return pickRandom(available);
    }

    case 'hard': {
      const winMove = findImmediateWinningMove(
        board,
        aiSymbol,
        variant,
        aiQueue
      );
      if (winMove !== null) return winMove;

      const blockMove = findImmediateWinningMove(
        board,
        humanSymbol,
        variant,
        humanQueue
      );
      if (blockMove !== null) return blockMove;

      if (variant === 'bolt') {
        return Math.random() < 0.78
          ? getBestBoltMove(board, aiSymbol, xQueue, oQueue, 3)
          : getStrategicFallbackMove(board, available);
      }

      if (Math.random() < 0.72) {
        return getBestClassicMove(board, aiSymbol);
      }
      return getStrategicFallbackMove(board, available);
    }

    case 'unbeatable': {
      if (variant === 'bolt') {
        const winMove = findImmediateWinningMove(
          board,
          aiSymbol,
          variant,
          aiQueue
        );
        if (winMove !== null) return winMove;
        return getBestBoltMove(board, aiSymbol, xQueue, oQueue, 5);
      }
      return getBestClassicMove(board, aiSymbol);
    }
  }
}
