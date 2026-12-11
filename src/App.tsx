import { useEffect, useRef, useState } from 'react';
import { ResetButton } from './components/ResetButton';
import { CircleIcon, CloseIcon, ScoreBoard } from './components/ScoreBoard';

type CellValue = 0 | 1 | 2;

const WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const INITIAL_BOARD: CellValue[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];

function playClickSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Ignore audio context restrictions
  }
}

export function App() {
  const [board, setBoard] = useState<CellValue[]>(INITIAL_BOARD);
  // true => Player 1 (O), false => Player 2 (X)
  const [isPlayerO, setIsPlayerO] = useState<boolean>(true);
  const [games, setGames] = useState<number>(0);
  const [xScore, setXScore] = useState<number>(0);
  const [oScore, setOScore] = useState<number>(0);
  const [winner, setWinner] = useState<string>('TicTocToe');
  const [isLocked, setIsLocked] = useState<boolean>(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const isEmptyBoard = (cells: CellValue[]): boolean => {
    return cells.every((cell) => cell === 0);
  };

  const resetBoard = (incrementIfNonEmpty = true) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setBoard((prevBoard) => {
      if (incrementIfNonEmpty && !isEmptyBoard(prevBoard)) {
        setGames((g) => g + 1);
      }
      return [...INITIAL_BOARD];
    });
    setIsLocked(false);
    setWinner((prev) => (prev === 'TicTocToe' ? prev : ''));
    playClickSound();
  };

  const handleCellClick = (index: number) => {
    if (isLocked || board[index] !== 0) {
      return;
    }

    const nextBoard: CellValue[] = [...board];
    nextBoard[index] = isPlayerO ? 1 : 2;
    setBoard(nextBoard);
    setIsPlayerO((prev) => !prev);

    const oWon = WIN_LINES.some(
      ([a, b, c]) =>
        nextBoard[a] === 1 && nextBoard[b] === 1 && nextBoard[c] === 1
    );
    const xWon = WIN_LINES.some(
      ([a, b, c]) =>
        nextBoard[a] === 2 && nextBoard[b] === 2 && nextBoard[c] === 2
    );

    if (oWon) {
      setWinner('O Win');
      setIsLocked(true);
      timerRef.current = window.setTimeout(() => {
        setOScore((s) => s + 1);
        setGames((g) => g + 1);
        setBoard([...INITIAL_BOARD]);
        setWinner('');
        setIsLocked(false);
        playClickSound();
        timerRef.current = null;
      }, 3000);
      return;
    }

    if (xWon) {
      setWinner('X Win');
      setIsLocked(true);
      timerRef.current = window.setTimeout(() => {
        setXScore((s) => s + 1);
        setGames((g) => g + 1);
        setBoard([...INITIAL_BOARD]);
        setWinner('');
        setIsLocked(false);
        playClickSound();
        timerRef.current = null;
      }, 3000);
      return;
    }

    if (nextBoard.every((cell) => cell !== 0)) {
      setWinner('Draw');
    }
  };

  const renderCell = (index: number) => {
    const value = board[index];
    return (
      <button
        key={index}
        type="button"
        className="board-cell"
        disabled={isLocked || value !== 0}
        aria-label={`Cell ${index + 1}${
          value === 1 ? ' O' : value === 2 ? ' X' : ''
        }`}
        onClick={() => handleCellClick(index)}
      >
        {value === 1 && <CircleIcon size={70} color="#FF9800" />}
        {value === 2 && <CloseIcon size={70} color="#FFEB3B" />}
      </button>
    );
  };

  return (
    <div className="app-scaffold">
      <header className="app-bar">
        <h1 className="app-title">TicTocToe</h1>
        <ResetButton onReset={() => resetBoard(true)} />
      </header>

      <main className="board-container">
        <div className="board" role="grid" aria-label="Tic Tac Toe Board">
          <div className="board-row">
            {renderCell(0)}
            <div className="vertical-divider" />
            {renderCell(1)}
            <div className="vertical-divider" />
            {renderCell(2)}
          </div>

          <div className="horizontal-divider-wrap">
            <div className="horizontal-divider" />
          </div>

          <div className="board-row">
            {renderCell(3)}
            <div className="vertical-divider" />
            {renderCell(4)}
            <div className="vertical-divider" />
            {renderCell(5)}
          </div>

          <div className="horizontal-divider-wrap">
            <div className="horizontal-divider" />
          </div>

          <div className="board-row">
            {renderCell(6)}
            <div className="vertical-divider" />
            {renderCell(7)}
            <div className="vertical-divider" />
            {renderCell(8)}
          </div>
        </div>
      </main>

      <ScoreBoard oScore={oScore} xScore={xScore} games={games} winner={winner} />
    </div>
  );
}

export default App;
