import React from 'react';
import { formatCellLabel } from '../engine/gameLogic';
import { GameStats, MoveRecord } from '../types/game';

interface ScoreBoardProps {
  sessionDraws: number;
  sessionMatches: number;
  stats: GameStats;
  moveHistory: MoveRecord[];
  player1Name: string;
  player2Label: string;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  sessionDraws,
  sessionMatches,
  stats,
  moveHistory,
  player1Name,
  player2Label,
}) => {
  const winRate =
    stats.totalMatches > 0
      ? Math.round((stats.playerWins / stats.totalMatches) * 100)
      : 0;

  return (
    <div className="arena-column-side">
      <section className="glass-panel" aria-label="Match scoreboard">
        <h2 className="section-heading">Match Telemetry</h2>
        <div className="stats-mini-grid">
          <div className="mini-stat">
            <span className="mini-stat-label">Session Games</span>
            <span className="mini-stat-value">{sessionMatches}</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">Session Draws</span>
            <span className="mini-stat-value">{sessionDraws}</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">Win Streak</span>
            <span className="mini-stat-value">{stats.currentStreak}</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">All-Time Win %</span>
            <span className="mini-stat-value">{winRate}%</span>
          </div>
        </div>
      </section>

      <section className="glass-panel" aria-label="Move history">
        <h2 className="section-heading">Turn Log</h2>
        {moveHistory.length === 0 ? (
          <p className="setting-desc">
            Select any square or press keys 1–9 to place your first mark.
          </p>
        ) : (
          <div className="move-list">
            {[...moveHistory].reverse().map((move) => (
              <div key={move.moveNumber} className="move-item">
                <span>
                  #{move.moveNumber} ·{' '}
                  {move.player === 'p1' ? player1Name : player2Label}
                </span>
                <span className="font-mono-nums move-item-coord">
                  {move.symbol} · {formatCellLabel(move.index)}
                  {move.vanishedIndex !== undefined && (
                    <span className="move-vanish-note">
                      {' '}
                      (out {formatCellLabel(move.vanishedIndex)})
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
