import React, { useState } from 'react';
import { AIDifficulty, GameStats, MatchRecord } from '../types/game';
import { ConfirmDialog } from './ConfirmDialog';

interface StatisticsViewProps {
  stats: GameStats;
  player1Name: string;
  player2Name: string;
  onResetStats: () => void;
  onReplayMatch: (match: MatchRecord) => void;
}

const DIFFICULTY_LABELS: Record<AIDifficulty, string> = {
  easy: 'Easy AI',
  medium: 'Medium AI',
  hard: 'Hard AI',
  unbeatable: 'Unbeatable AI',
};

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  stats,
  player1Name,
  player2Name,
  onResetStats,
  onReplayMatch,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const totalDefeats = stats.aiWins + stats.localP2Wins;
  const winPercentage =
    stats.totalMatches > 0
      ? Math.round((stats.playerWins / stats.totalMatches) * 100)
      : 0;

  // Determine Best Player across recorded matches
  const bestPlayer = (() => {
    const candidates = [
      { label: player1Name, wins: stats.playerWins },
      { label: 'AI Opponent', wins: stats.aiWins },
      { label: player2Name, wins: stats.localP2Wins },
    ].sort((a, b) => b.wins - a.wins);
    if (candidates[0].wins === 0) return 'No matches yet';
    return `${candidates[0].label} (${candidates[0].wins} wins)`;
  })();

  // SVG Donut Chart calculations
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(stats.totalMatches, 1);
  const winPct = stats.playerWins / total;
  const drawPct = stats.draws / total;
  const lossPct = totalDefeats / total;

  const winDash = winPct * circumference;
  const drawDash = drawPct * circumference;
  const lossDash = lossPct * circumference;

  const winOffset = 0;
  const drawOffset = -winDash;
  const lossOffset = -(winDash + drawDash);

  return (
    <div className="page-stack view-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Statistics & Match History</h1>
          <p className="page-subtitle">
            Persistent performance analytics · Best player: {bestPlayer}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-danger"
          disabled={stats.totalMatches === 0}
          onClick={() => setConfirmReset(true)}
        >
          Reset Statistics
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Matches</span>
          <span className="kpi-value">{stats.totalMatches}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Player Victories</span>
          <span className="kpi-value" style={{ color: 'var(--success)' }}>
            {stats.playerWins}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">AI Wins</span>
          <span className="kpi-value" style={{ color: 'var(--accent-secondary)' }}>
            {stats.aiWins}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Draws</span>
          <span className="kpi-value" style={{ color: 'var(--warning)' }}>
            {stats.draws}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Defeats</span>
          <span className="kpi-value" style={{ color: 'var(--danger)' }}>
            {totalDefeats}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Win Rate</span>
          <span className="kpi-value" style={{ color: 'var(--accent-primary)' }}>
            {winPercentage}%
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Current Streak</span>
          <span className="kpi-value">{stats.currentStreak}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Best Streak</span>
          <span className="kpi-value">{stats.bestStreak}</span>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-grid">
        <section className="glass-panel" aria-label="Outcome distribution chart">
          <h2 className="section-heading">Outcome Distribution</h2>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              flexWrap: 'wrap',
              gap: '20px',
              paddingTop: '8px',
            }}
          >
            <svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="Match outcomes donut chart">
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke="var(--bg-control)"
                strokeWidth="16"
              />
              {stats.totalMatches > 0 && (
                <>
                  <circle
                    cx="74"
                    cy="74"
                    r={radius}
                    fill="none"
                    stroke="var(--success)"
                    strokeWidth="16"
                    strokeDasharray={`${winDash} ${circumference}`}
                    strokeDashoffset={winOffset}
                    transform="rotate(-90 74 74)"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={radius}
                    fill="none"
                    stroke="var(--warning)"
                    strokeWidth="16"
                    strokeDasharray={`${drawDash} ${circumference}`}
                    strokeDashoffset={drawOffset}
                    transform="rotate(-90 74 74)"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={radius}
                    fill="none"
                    stroke="var(--danger)"
                    strokeWidth="16"
                    strokeDasharray={`${lossDash} ${circumference}`}
                    strokeDashoffset={lossOffset}
                    transform="rotate(-90 74 74)"
                  />
                </>
              )}
              <text
                x="74"
                y="71"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="22"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {winPercentage}%
              </text>
              <text
                x="74"
                y="90"
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="11"
              >
                Win Rate
              </text>
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '150px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--success)', fontWeight: 600 }}>Victories</span>
                <span className="font-mono-nums">{stats.playerWins}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--warning)', fontWeight: 600 }}>Draws</span>
                <span className="font-mono-nums">{stats.draws}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--danger)', fontWeight: 600 }}>Defeats</span>
                <span className="font-mono-nums">{totalDefeats}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="glass-panel" aria-label="AI difficulty breakdown">
          <h2 className="section-heading">Performance by AI Tier</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {(['easy', 'medium', 'hard', 'unbeatable'] as AIDifficulty[]).map(
              (tier) => {
                const record = stats.byDifficulty[tier];
                const tierTotal = record.wins + record.losses + record.draws;
                const tierWinRate =
                  tierTotal > 0 ? Math.round((record.wins / tierTotal) * 100) : 0;

                return (
                  <div key={tier} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                      <span style={{ fontWeight: 600 }}>{DIFFICULTY_LABELS[tier]}</span>
                      <span className="font-mono-nums" style={{ color: 'var(--text-secondary)' }}>
                        {record.wins}W · {record.draws}D · {record.losses}L ({tierWinRate}%)
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${tierWinRate}%`,
                          background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                        }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </section>
      </div>

      {/* Match History */}
      <section className="glass-panel" aria-label="Recent match history">
        <h2 className="section-heading">Recent Match History</h2>
        {stats.matchHistory.length === 0 ? (
          <p className="setting-desc">
            No completed matches recorded yet. Finish a game against AI or a friend to see results here.
          </p>
        ) : (
          <div className="history-list">
            {stats.matchHistory.map((match) => {
              const dateLabel = new Date(match.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              const resultColor =
                match.winnerRole === 'p1'
                  ? 'var(--success)'
                  : match.winnerRole === 'draw'
                  ? 'var(--warning)'
                  : 'var(--danger)';
              const resultText =
                match.winnerRole === 'draw'
                  ? 'Draw'
                  : `${match.winnerName} won (${match.winnerSymbol})`;

              const hasReplay =
                Array.isArray(match.moves) && match.moves.length > 0;
              const variantLabel =
                match.variant === 'bolt' ? 'Bolt' : 'Classic';
              const seriesLabel =
                match.seriesFormat && match.seriesFormat > 1
                  ? ` · Bo${match.seriesFormat}`
                  : '';

              return (
                <div key={match.id} className="history-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                      {match.p1Name} vs {match.p2Name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {match.mode === 'ai'
                        ? `AI · ${match.difficulty ?? 'medium'}`
                        : 'Local Multiplayer'}{' '}
                      · {variantLabel}
                      {seriesLabel} · {match.movesCount} moves · {dateLabel}
                    </div>
                  </div>
                  <div className="history-row-actions">
                    <div
                      className="font-mono-nums"
                      style={{ fontWeight: 700, fontSize: '0.88rem', color: resultColor }}
                    >
                      {resultText}
                    </div>
                    {hasReplay && (
                      <button
                        type="button"
                        className="btn btn-secondary history-replay-btn"
                        onClick={() => onReplayMatch(match)}
                      >
                        Replay
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset All Statistics?"
        message="This will permanently clear your match history, win/draw counts, and winning streaks from local storage."
        confirmLabel="Reset Stats"
        destructive
        onConfirm={() => {
          setConfirmReset(false);
          onResetStats();
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
