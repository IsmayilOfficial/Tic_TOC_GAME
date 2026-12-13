import React, { useEffect, useRef, useState } from 'react';
import { previewSoundEffect } from '../audio/soundEngine';
import {
  CYBER_LASER_EFFECTS,
  DEFAULT_SOUND_EFFECTS,
  GALAXY_CHIME_EFFECTS,
  getThemeSoundPreset,
} from '../storage/persistence';
import {
  GameSettings,
  PlayerSymbol,
  SoundEffectConfig,
  SoundEffectKey,
  SoundProfile,
} from '../types/game';

interface AudioControlPanelProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
}

const SOUND_EFFECT_META: {
  key: SoundEffectKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'move',
    label: 'Move Clicks',
    description: 'Distinct placement tones for X and O moves',
  },
  {
    key: 'victory',
    label: 'Victory Chime',
    description: 'Celebration chord sequence when a player wins',
  },
  {
    key: 'draw',
    label: 'Draw Tone',
    description: 'Balanced two-note cue when a match ends in a tie',
  },
  {
    key: 'start',
    label: 'Game Start',
    description: 'Rising chime played when starting a new match',
  },
  {
    key: 'click',
    label: 'UI Button Clicks',
    description: 'Subtle feedback for navigation, undo, and menu buttons',
  },
];

const SOUND_PROFILES: { id: SoundProfile; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'warm', label: 'Warm' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'cyberLaser', label: 'Cyber Laser' },
  { id: 'galaxyChime', label: 'Galaxy Chime' },
];

export const AudioControlPanel: React.FC<AudioControlPanelProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const [testingKey, setTestingKey] = useState<SoundEffectKey | null>(null);
  const [nextMovePreviewSymbol, setNextMovePreviewSymbol] =
    useState<PlayerSymbol>('X');
  const testTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (testTimerRef.current !== null) {
        window.clearTimeout(testTimerRef.current);
      }
    };
  }, []);

  const updateSingleEffect = (
    key: SoundEffectKey,
    patch: Partial<SoundEffectConfig>
  ) => {
    onUpdateSettings({
      soundEffects: {
        ...settings.soundEffects,
        [key]: {
          ...settings.soundEffects[key],
          ...patch,
        },
      },
    });
  };

  const handleTest = (key: SoundEffectKey) => {
    const config = settings.soundEffects[key];
    const symbolToPlay = key === 'move' ? nextMovePreviewSymbol : 'X';
    if (key === 'move') {
      setNextMovePreviewSymbol((prev) => (prev === 'X' ? 'O' : 'X'));
    }

    previewSoundEffect(key, settings.soundVolume, config, symbolToPlay);
    setTestingKey(key);

    if (testTimerRef.current !== null) {
      window.clearTimeout(testTimerRef.current);
    }
    testTimerRef.current = window.setTimeout(() => {
      setTestingKey(null);
      testTimerRef.current = null;
    }, 360);
  };

  const handleResetAudio = () => {
    const preset = getThemeSoundPreset(settings.theme);
    onUpdateSettings({
      soundEnabled: true,
      soundVolume: 0.7,
      themeAudioSync: true,
      soundEffects: preset,
    });
    previewSoundEffect('click', 0.7, preset.click);
  };

  const applyPresetPack = (
    effects: Record<SoundEffectKey, SoundEffectConfig>
  ) => {
    const cloned: Record<SoundEffectKey, SoundEffectConfig> = {
      move: { ...effects.move },
      click: { ...effects.click },
      start: { ...effects.start },
      victory: { ...effects.victory },
      draw: { ...effects.draw },
    };
    onUpdateSettings({
      soundEnabled: true,
      soundEffects: cloned,
    });
    previewSoundEffect('victory', settings.soundVolume, cloned.victory);
  };

  return (
    <section
      className="glass-panel audio-panel-card"
      aria-label="Audio control panel"
    >
      <div className="audio-panel-header">
        <div>
          <h2 className="section-heading" style={{ marginBottom: 4 }}>
            Audio Control Panel
          </h2>
          <p className="setting-desc">
            Test and customize individual sound effects, synth presets, and theme audio sync.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.82rem' }}
            onClick={() => applyPresetPack(CYBER_LASER_EFFECTS)}
          >
            Cyber Laser Preset
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.82rem' }}
            onClick={() => applyPresetPack(GALAXY_CHIME_EFFECTS)}
          >
            Galaxy Chime Preset
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.82rem' }}
            onClick={() => applyPresetPack(DEFAULT_SOUND_EFFECTS)}
          >
            Classic Mix
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 38, padding: '6px 14px', fontSize: '0.82rem' }}
            onClick={handleResetAudio}
          >
            Reset Audio
          </button>
        </div>
      </div>

      {/* Master Audio Controls */}
      <div className="audio-master-bar">
        <div className="audio-master-item">
          <div>
            <div className="setting-label">Master Sound</div>
            <div className="setting-desc">
              {settings.soundEnabled
                ? 'Active across all enabled effects'
                : 'All gameplay audio muted'}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            aria-label="Toggle master sound"
            className={`toggle-switch ${settings.soundEnabled ? 'is-on' : ''}`}
            onClick={() =>
              onUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
          >
            <span className="toggle-thumb" />
          </button>
        </div>

        <div className="audio-master-item">
          <div>
            <div className="setting-label">Master Volume</div>
            <div className="setting-desc font-mono-nums">
              {Math.round(settings.soundVolume * 100)}%
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.soundVolume * 100)}
            aria-label="Master volume"
            className="range-slider"
            onChange={(e) =>
              onUpdateSettings({
                soundVolume: Number(e.target.value) / 100,
              })
            }
          />
        </div>

        <div className="audio-master-item">
          <div>
            <div className="setting-label">Theme Audio Sync</div>
            <div className="setting-desc">
              Auto-switch Cyber Laser & Galaxy Chime with theme
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.themeAudioSync}
            aria-label="Toggle theme audio sync"
            className={`toggle-switch ${settings.themeAudioSync ? 'is-on' : ''}`}
            onClick={() => {
              const nextSync = !settings.themeAudioSync;
              if (nextSync) {
                const syncedPreset = getThemeSoundPreset(settings.theme);
                onUpdateSettings({
                  themeAudioSync: true,
                  soundEffects: syncedPreset,
                });
                previewSoundEffect('start', settings.soundVolume, syncedPreset.start);
              } else {
                onUpdateSettings({ themeAudioSync: false });
              }
            }}
          >
            <span className="toggle-thumb" />
          </button>
        </div>
      </div>

      {/* Individual Sound Effect Rows */}
      <div className="audio-effects-list">
        {SOUND_EFFECT_META.map((item) => {
          const config = settings.soundEffects[item.key];
          const isTesting = testingKey === item.key;

          return (
            <div
              key={item.key}
              className={`audio-effect-row ${
                !settings.soundEnabled || !config.enabled ? 'is-muted-row' : ''
              }`}
            >
              <div className="audio-effect-info">
                <div className="setting-label">{item.label}</div>
                <div className="setting-desc">{item.description}</div>
              </div>

              <div className="audio-effect-controls">
                <select
                  aria-label={`${item.label} tone profile`}
                  className="difficulty-select"
                  value={config.profile}
                  onChange={(e) => {
                    const nextProfile = e.target.value as SoundProfile;
                    updateSingleEffect(item.key, { profile: nextProfile });
                    previewSoundEffect(
                      item.key,
                      settings.soundVolume,
                      { ...config, profile: nextProfile },
                      'X'
                    );
                  }}
                >
                  {SOUND_PROFILES.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.label}
                    </option>
                  ))}
                </select>

                <div className="audio-volume-wrap">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(config.volume * 100)}
                    aria-label={`${item.label} volume`}
                    className="range-slider audio-effect-slider"
                    onChange={(e) =>
                      updateSingleEffect(item.key, {
                        volume: Number(e.target.value) / 100,
                      })
                    }
                  />
                  <span className="font-mono-nums audio-vol-pct">
                    {Math.round(config.volume * 100)}%
                  </span>
                </div>

                <button
                  type="button"
                  className={`btn ${
                    isTesting ? 'btn-primary' : 'btn-secondary'
                  } audio-test-btn`}
                  aria-label={`Test ${item.label}`}
                  onClick={() => handleTest(item.key)}
                >
                  {isTesting ? 'Playing' : 'Test'}
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={config.enabled}
                  aria-label={`Toggle ${item.label}`}
                  className={`toggle-switch ${config.enabled ? 'is-on' : ''}`}
                  onClick={() =>
                    updateSingleEffect(item.key, { enabled: !config.enabled })
                  }
                >
                  <span className="toggle-thumb" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
