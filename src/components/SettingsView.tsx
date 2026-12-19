import React, { useState } from 'react';
import {
  AIDifficulty,
  AvatarId,
  GameMode,
  GameSettings,
  GameVariant,
  PlayerSymbol,
  SeriesFormat,
  StartingRule,
  ThemeId,
} from '../types/game';
import { AudioControlPanel } from './AudioControlPanel';
import { ConfirmDialog } from './ConfirmDialog';
import { AvatarIcon } from './GameLogo';

interface SettingsViewProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>, resetActiveBoard?: boolean) => void;
  onResetStats: () => void;
}

const THEMES: { id: ThemeId; name: string; swatch: string }[] = [
  { id: 'midnight', name: 'Midnight Dark', swatch: 'linear-gradient(135deg, #070B14, #22D3EE)' },
  { id: 'cyber', name: 'Neon Cyber', swatch: 'linear-gradient(135deg, #04070E, #00F5D4)' },
  { id: 'galaxy', name: 'Purple Galaxy', swatch: 'linear-gradient(135deg, #0C0618, #C084FC)' },
  { id: 'light', name: 'Minimal Light', swatch: 'linear-gradient(135deg, #F1F5F9, #0284C7)' },
];

const COLOR_PRESETS = [
  '#22D3EE',
  '#00F5D4',
  '#38BDF8',
  '#A78BFA',
  '#C084FC',
  '#F472B6',
  '#FB923C',
  '#FBBF24',
  '#34D399',
];

const AVATARS: AvatarId[] = ['bolt', 'shield', 'crown', 'orbit'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetStats,
}) => {
  const [confirmStatsReset, setConfirmStatsReset] = useState(false);

  return (
    <div className="page-stack view-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Customization</h1>
          <p className="page-subtitle">
            All preferences are saved automatically to your device.
          </p>
        </div>
      </div>

      <div className="settings-grid">
        {/* Gameplay & AI */}
        <section className="glass-panel" aria-label="Gameplay settings">
          <h2 className="section-heading">Match & AI Rules</h2>

          <div className="setting-row">
            <span className="setting-label">Game Mode</span>
            <div className="segmented-group">
              {(
                [
                  { id: 'ai', label: 'Play vs AI' },
                  { id: 'local', label: 'Local Multiplayer' },
                ] as { id: GameMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`segmented-btn ${
                    settings.mode === item.id ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ mode: item.id }, true)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span className="setting-label">Rule Variant</span>
            <div className="segmented-group">
              {(
                [
                  { id: 'classic', label: 'Classic 3×3' },
                  { id: 'bolt', label: 'Bolt Twist' },
                ] as { id: GameVariant; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`segmented-btn ${
                    settings.variant === item.id ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ variant: item.id }, true)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="setting-desc">
              {settings.variant === 'classic'
                ? 'Classic: Traditional 3×3 grid where filled boards end in a draw.'
                : 'Bolt Twist: Each player keeps at most 3 marks — placing a 4th vanishes the oldest mark. Zero draws.'}
            </span>
          </div>

          <div className="setting-row">
            <span className="setting-label">Series Format</span>
            <div className="segmented-group">
              {(
                [
                  { id: 1, label: 'Single' },
                  { id: 3, label: 'Best of 3' },
                  { id: 5, label: 'Best of 5' },
                ] as { id: SeriesFormat; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`segmented-btn ${
                    settings.seriesFormat === item.id ? 'is-active' : ''
                  }`}
                  onClick={() =>
                    onUpdateSettings({ seriesFormat: item.id }, true)
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span className="setting-label">AI Difficulty</span>
            <div className="segmented-group" style={{ flexWrap: 'wrap' }}>
              {(['easy', 'medium', 'hard', 'unbeatable'] as AIDifficulty[]).map(
                (tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={`segmented-btn ${
                      settings.difficulty === tier ? 'is-active' : ''
                    }`}
                    onClick={() => onUpdateSettings({ difficulty: tier }, true)}
                  >
                    {tier.charAt(0).toUpperCase() + tier.slice(1)}
                  </button>
                )
              )}
            </div>
            <span className="setting-desc">
              {settings.difficulty === 'easy' &&
                'Easy: Plays random legal moves.'}
              {settings.difficulty === 'medium' &&
                'Medium: Mixes tactical wins/blocks with occasional mistakes.'}
              {settings.difficulty === 'hard' &&
                'Hard: Actively wins, blocks threats, and plays strong positions.'}
              {settings.difficulty === 'unbeatable' &&
                'Unbeatable: Optimal Minimax engine (deep alpha-beta search in Bolt mode).'}
            </span>
          </div>

          <div className="setting-row">
            <span className="setting-label">Starting Player Rule</span>
            <div className="segmented-group">
              {(
                [
                  { id: 'alternate', label: 'Alternate Rounds' },
                  { id: 'p1', label: 'Player 1 Always' },
                ] as { id: StartingRule; label: string }[]
              ).map((rule) => (
                <button
                  key={rule.id}
                  type="button"
                  className={`segmented-btn ${
                    settings.startingRule === rule.id ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ startingRule: rule.id })}
                >
                  {rule.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Theme & Visuals */}
        <section className="glass-panel" aria-label="Theme and symbol settings">
          <h2 className="section-heading">Themes & Symbol Colors</h2>

          <div className="setting-row">
            <span className="setting-label">Arena Theme</span>
            <div className="theme-grid">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  className={`theme-card ${
                    settings.theme === theme.id ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ theme: theme.id })}
                >
                  <span
                    className="theme-swatch"
                    style={{ background: theme.swatch }}
                    aria-hidden="true"
                  />
                  <span>{theme.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span className="setting-label">X Symbol Color</span>
            <div className="color-swatches">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={`x-${hex}`}
                  type="button"
                  className={`color-swatch-btn ${
                    settings.xColor === hex ? 'is-active' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select X color ${hex}`}
                  onClick={() => onUpdateSettings({ xColor: hex })}
                />
              ))}
              <input
                type="color"
                aria-label="Custom X color picker"
                value={settings.xColor}
                onChange={(e) => onUpdateSettings({ xColor: e.target.value })}
                style={{ width: 34, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }}
              />
            </div>
          </div>

          <div className="setting-row">
            <span className="setting-label">O Symbol Color</span>
            <div className="color-swatches">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={`o-${hex}`}
                  type="button"
                  className={`color-swatch-btn ${
                    settings.oColor === hex ? 'is-active' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select O color ${hex}`}
                  onClick={() => onUpdateSettings({ oColor: hex })}
                />
              ))}
              <input
                type="color"
                aria-label="Custom O color picker"
                value={settings.oColor}
                onChange={(e) => onUpdateSettings({ oColor: e.target.value })}
                style={{ width: 34, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }}
              />
            </div>
          </div>
        </section>

        {/* Player Customization */}
        <section className="glass-panel" aria-label="Player customization">
          <h2 className="section-heading">Players & Avatars</h2>

          <div className="setting-row">
            <label htmlFor="p1-name-input" className="setting-label">
              Player 1 Name
            </label>
            <input
              id="p1-name-input"
              type="text"
              maxLength={20}
              className="text-input"
              value={settings.player1Name}
              onChange={(e) =>
                onUpdateSettings({ player1Name: e.target.value })
              }
            />
          </div>

          <div className="setting-row">
            <span className="setting-label">Player 1 Symbol & Avatar</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <div className="segmented-group">
                {(['X', 'O'] as PlayerSymbol[]).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    className={`segmented-btn ${
                      settings.player1Symbol === sym ? 'is-active' : ''
                    }`}
                    onClick={() => onUpdateSettings({ player1Symbol: sym }, true)}
                  >
                    Play as {sym}
                  </button>
                ))}
              </div>
              <div className="segmented-group">
                {AVATARS.map((av) => (
                  <button
                    key={`p1-${av}`}
                    type="button"
                    aria-label={`Player 1 avatar ${av}`}
                    className={`segmented-btn ${
                      settings.player1Avatar === av ? 'is-active' : ''
                    }`}
                    onClick={() => onUpdateSettings({ player1Avatar: av })}
                  >
                    <AvatarIcon avatar={av} size={16} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="setting-row">
            <label htmlFor="p2-name-input" className="setting-label">
              Player 2 Name (Local Multiplayer)
            </label>
            <input
              id="p2-name-input"
              type="text"
              maxLength={20}
              className="text-input"
              value={settings.player2Name}
              onChange={(e) =>
                onUpdateSettings({ player2Name: e.target.value })
              }
            />
          </div>

          <div className="setting-row">
            <span className="setting-label">Player 2 Avatar</span>
            <div className="segmented-group" style={{ width: 'fit-content' }}>
              {AVATARS.map((av) => (
                <button
                  key={`p2-${av}`}
                  type="button"
                  aria-label={`Player 2 avatar ${av}`}
                  className={`segmented-btn ${
                    settings.player2Avatar === av ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ player2Avatar: av })}
                >
                  <AvatarIcon avatar={av} size={16} />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Motion, Data & About */}
        <section className="glass-panel" aria-label="Motion, data, and about">
          <h2 className="section-heading">Motion, Data & About</h2>

          <div className="setting-row-inline">
            <div>
              <div className="setting-label">Animations & Confetti</div>
              <div className="setting-desc">
                Smooth symbol strokes & celebration effects
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.animationsEnabled}
              aria-label="Toggle animations"
              className={`toggle-switch ${
                settings.animationsEnabled ? 'is-on' : ''
              }`}
              onClick={() =>
                onUpdateSettings({
                  animationsEnabled: !settings.animationsEnabled,
                })
              }
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div className="setting-row-inline">
            <div>
              <div className="setting-label">Statistics Data</div>
              <div className="setting-desc">Clear saved match records & streaks</div>
            </div>
            <button
              type="button"
              className="btn btn-danger"
              style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.84rem' }}
              onClick={() => setConfirmStatsReset(true)}
            >
              Reset Stats
            </button>
          </div>

          <div className="setting-row" style={{ paddingBottom: 0 }}>
            <span className="setting-label">About & Keyboard Controls</span>
            <p className="setting-desc">
              TicTocToe Tactical Arena · Keys 1–9 place a mark, Arrow keys navigate
              the grid, U undoes the last move, and R restarts the match.
            </p>
          </div>
        </section>

        {/* Dedicated Audio Control Panel */}
        <AudioControlPanel
          settings={settings}
          onUpdateSettings={(patch) => onUpdateSettings(patch)}
        />
      </div>

      <ConfirmDialog
        open={confirmStatsReset}
        title="Reset Saved Statistics?"
        message="All recorded wins, draws, defeats, and match history will be cleared."
        confirmLabel="Clear Data"
        destructive
        onConfirm={() => {
          setConfirmStatsReset(false);
          onResetStats();
        }}
        onCancel={() => setConfirmStatsReset(false)}
      />
    </div>
  );
};
