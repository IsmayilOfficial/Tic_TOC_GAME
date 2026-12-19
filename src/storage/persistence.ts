import {
  GameSettings,
  GameStats,
  SoundEffectConfig,
  SoundEffectKey,
  SoundProfile,
  ThemeId,
} from '../types/game';

const SETTINGS_STORAGE_KEY = 'tictoctoe.settings.v1';
const STATS_STORAGE_KEY = 'tictoctoe.stats.v1';

const VALID_PROFILES: readonly SoundProfile[] = [
  'classic',
  'crystal',
  'warm',
  'arcade',
  'cyberLaser',
  'galaxyChime',
];

export const DEFAULT_SOUND_EFFECTS: Record<SoundEffectKey, SoundEffectConfig> =
  {
    move: { enabled: true, volume: 0.85, profile: 'classic' },
    click: { enabled: true, volume: 0.65, profile: 'classic' },
    start: { enabled: true, volume: 0.75, profile: 'crystal' },
    victory: { enabled: true, volume: 0.9, profile: 'classic' },
    draw: { enabled: true, volume: 0.75, profile: 'warm' },
  };

export const CYBER_LASER_EFFECTS: Record<SoundEffectKey, SoundEffectConfig> = {
  move: { enabled: true, volume: 0.85, profile: 'cyberLaser' },
  click: { enabled: true, volume: 0.65, profile: 'cyberLaser' },
  start: { enabled: true, volume: 0.8, profile: 'cyberLaser' },
  victory: { enabled: true, volume: 0.9, profile: 'cyberLaser' },
  draw: { enabled: true, volume: 0.75, profile: 'cyberLaser' },
};

export const GALAXY_CHIME_EFFECTS: Record<SoundEffectKey, SoundEffectConfig> =
  {
    move: { enabled: true, volume: 0.85, profile: 'galaxyChime' },
    click: { enabled: true, volume: 0.65, profile: 'galaxyChime' },
    start: { enabled: true, volume: 0.8, profile: 'galaxyChime' },
    victory: { enabled: true, volume: 0.9, profile: 'galaxyChime' },
    draw: { enabled: true, volume: 0.75, profile: 'galaxyChime' },
  };

export function getThemeSoundPreset(
  theme: ThemeId
): Record<SoundEffectKey, SoundEffectConfig> {
  if (theme === 'cyber') {
    return {
      move: { ...CYBER_LASER_EFFECTS.move },
      click: { ...CYBER_LASER_EFFECTS.click },
      start: { ...CYBER_LASER_EFFECTS.start },
      victory: { ...CYBER_LASER_EFFECTS.victory },
      draw: { ...CYBER_LASER_EFFECTS.draw },
    };
  }
  if (theme === 'galaxy') {
    return {
      move: { ...GALAXY_CHIME_EFFECTS.move },
      click: { ...GALAXY_CHIME_EFFECTS.click },
      start: { ...GALAXY_CHIME_EFFECTS.start },
      victory: { ...GALAXY_CHIME_EFFECTS.victory },
      draw: { ...GALAXY_CHIME_EFFECTS.draw },
    };
  }
  return {
    move: { ...DEFAULT_SOUND_EFFECTS.move },
    click: { ...DEFAULT_SOUND_EFFECTS.click },
    start: { ...DEFAULT_SOUND_EFFECTS.start },
    victory: { ...DEFAULT_SOUND_EFFECTS.victory },
    draw: { ...DEFAULT_SOUND_EFFECTS.draw },
  };
}

export const DEFAULT_SETTINGS: GameSettings = {
  mode: 'ai',
  variant: 'classic',
  seriesFormat: 1,
  difficulty: 'medium',
  theme: 'midnight',
  player1Name: 'Player 1',
  player2Name: 'Player 2',
  player1Symbol: 'X',
  player1Avatar: 'bolt',
  player2Avatar: 'shield',
  xColor: '#22D3EE',
  oColor: '#A78BFA',
  soundEnabled: true,
  soundVolume: 0.7,
  themeAudioSync: true,
  soundEffects: DEFAULT_SOUND_EFFECTS,
  animationsEnabled: true,
  startingRule: 'alternate',
};

export const DEFAULT_STATS: GameStats = {
  totalMatches: 0,
  playerWins: 0,
  localP2Wins: 0,
  aiWins: 0,
  draws: 0,
  currentStreak: 0,
  bestStreak: 0,
  byDifficulty: {
    easy: { wins: 0, losses: 0, draws: 0 },
    medium: { wins: 0, losses: 0, draws: 0 },
    hard: { wins: 0, losses: 0, draws: 0 },
    unbeatable: { wins: 0, losses: 0, draws: 0 },
  },
  matchHistory: [],
};

function mergeSoundEffect(
  base: SoundEffectConfig,
  incoming?: Partial<SoundEffectConfig>
): SoundEffectConfig {
  const profile =
    incoming?.profile && VALID_PROFILES.includes(incoming.profile)
      ? incoming.profile
      : base.profile;

  return {
    enabled:
      typeof incoming?.enabled === 'boolean' ? incoming.enabled : base.enabled,
    volume:
      typeof incoming?.volume === 'number'
        ? Math.max(0, Math.min(1, incoming.volume))
        : base.volume,
    profile,
  };
}

export function loadSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const variant =
      parsed.variant === 'bolt' || parsed.variant === 'classic'
        ? parsed.variant
        : DEFAULT_SETTINGS.variant;
    const seriesFormat =
      parsed.seriesFormat === 1 ||
      parsed.seriesFormat === 3 ||
      parsed.seriesFormat === 5
        ? parsed.seriesFormat
        : DEFAULT_SETTINGS.seriesFormat;

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      variant,
      seriesFormat,
      soundVolume:
        typeof parsed.soundVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.soundVolume))
          : DEFAULT_SETTINGS.soundVolume,
      themeAudioSync:
        typeof parsed.themeAudioSync === 'boolean'
          ? parsed.themeAudioSync
          : DEFAULT_SETTINGS.themeAudioSync,
      soundEffects: {
        move: mergeSoundEffect(
          DEFAULT_SOUND_EFFECTS.move,
          parsed.soundEffects?.move
        ),
        click: mergeSoundEffect(
          DEFAULT_SOUND_EFFECTS.click,
          parsed.soundEffects?.click
        ),
        start: mergeSoundEffect(
          DEFAULT_SOUND_EFFECTS.start,
          parsed.soundEffects?.start
        ),
        victory: mergeSoundEffect(
          DEFAULT_SOUND_EFFECTS.victory,
          parsed.soundEffects?.victory
        ),
        draw: mergeSoundEffect(
          DEFAULT_SOUND_EFFECTS.draw,
          parsed.soundEffects?.draw
        ),
      },
      player1Name:
        typeof parsed.player1Name === 'string' && parsed.player1Name.trim()
          ? parsed.player1Name.slice(0, 20)
          : DEFAULT_SETTINGS.player1Name,
      player2Name:
        typeof parsed.player2Name === 'string' && parsed.player2Name.trim()
          ? parsed.player2Name.slice(0, 20)
          : DEFAULT_SETTINGS.player2Name,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStats(): GameStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      byDifficulty: {
        easy: {
          ...DEFAULT_STATS.byDifficulty.easy,
          ...(parsed.byDifficulty?.easy ?? {}),
        },
        medium: {
          ...DEFAULT_STATS.byDifficulty.medium,
          ...(parsed.byDifficulty?.medium ?? {}),
        },
        hard: {
          ...DEFAULT_STATS.byDifficulty.hard,
          ...(parsed.byDifficulty?.hard ?? {}),
        },
        unbeatable: {
          ...DEFAULT_STATS.byDifficulty.unbeatable,
          ...(parsed.byDifficulty?.unbeatable ?? {}),
        },
      },
      matchHistory: Array.isArray(parsed.matchHistory)
        ? parsed.matchHistory.slice(0, 50)
        : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: GameStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}
