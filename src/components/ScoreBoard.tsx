import React from 'react';

interface ScoreBoardProps {
  oScore: number;
  xScore: number;
  games: number;
  winner: string;
}

export const CircleIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = '#FF9800',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="8.5"
      stroke={color}
      strokeWidth="2.2"
    />
  </svg>
);

export const CloseIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 26,
  color = '#FFEB3B',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
      fill={color}
    />
  </svg>
);

export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  oScore,
  xScore,
  games,
  winner,
}) => {
  return (
    <footer className="scoreboard">
      <div className="winner-banner">
        <span className="winner-text">{winner}</span>
      </div>
      <div className="score-panel">
        <div className="score-col">
          <CircleIcon size={24} color="#FF9800" />
          <span className="score-label">Player1</span>
          <span className="score-value">{oScore}</span>
        </div>
        <div className="score-col-games">
          <span className="games-text">Games</span>
          <span className="games-text">{games}</span>
        </div>
        <div className="score-col">
          <CloseIcon size={26} color="#FFEB3B" />
          <span className="score-label">Player2</span>
          <span className="score-value">{xScore}</span>
        </div>
      </div>
      <div className="score-bottom-pad" />
    </footer>
  );
};
