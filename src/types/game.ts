export type PlayerSymbol = 'X' | 'O';
export type CellValue = PlayerSymbol | null;
export type BoardState = CellValue[];

export type GameMode = 'ai' | 'local';
export type GameVariant = 'classic' | 'bolt';
export type SeriesFormat = 1 | 3 | 5;
export type AIDifficulty = 'easy' | 'medium' | 'hard' | 'unbeatable';
export type ThemeId = 'midnight' | 'cyber' | 'galaxy' | 'light';
export type AvatarId = 'bolt' | 'shield' | 'crown' | 'orbit' | 'cpu';
export type AppTab = 'game' | 'stats' | 'settings';
export type StartingRule = 'p1' | 'alternate';
export type SoundEffectKey = 'move' | 'click' | 'start' | 'victory' | 'draw';
export type SoundProfile =
  | 'classic'
  | 'crystal'
  | 'warm'
  | 'arcade'
  | 'cyberLaser'
  | 'galaxyChime';

export interface SoundEffectConfig {
  enabled: boolean;
  volume: number;
  profile: SoundProfile;
}

export interface MoveRecord {
  index: number;
  symbol: PlayerSymbol;
  player: 'p1' | 'p2';
  moveNumber: number;
  vanishedIndex?: number;
}

export interface WinEvaluation {
  status: 'playing' | 'won' | 'draw';
  winnerSymbol: PlayerSymbol | null;
  winLineIndex: number | null;
  winningCells: readonly [number, number, number] | null;
}

export interface MatchRecord {
  id: string;
  timestamp: number;
  mode: GameMode;
  variant?: GameVariant;
  difficulty?: AIDifficulty;
  seriesFormat?: SeriesFormat;
  seriesGameNumber?: number;
  winnerRole: 'p1' | 'p2' | 'ai' | 'draw';
  winnerName: string;
  winnerSymbol: PlayerSymbol | null;
  p1Name: string;
  p2Name: string;
  p1Symbol?: PlayerSymbol;
  movesCount: number;
  moves?: MoveRecord[];
}

export interface DifficultyStats {
  wins: number;
  losses: number;
  draws: number;
}

export interface GameStats {
  totalMatches: number;
  playerWins: number;
  localP2Wins: number;
  aiWins: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  byDifficulty: Record<AIDifficulty, DifficultyStats>;
  matchHistory: MatchRecord[];
}

export interface GameSettings {
  mode: GameMode;
  variant: GameVariant;
  seriesFormat: SeriesFormat;
  difficulty: AIDifficulty;
  theme: ThemeId;
  player1Name: string;
  player2Name: string;
  player1Symbol: PlayerSymbol;
  player1Avatar: AvatarId;
  player2Avatar: AvatarId;
  xColor: string;
  oColor: string;
  soundEnabled: boolean;
  soundVolume: number;
  themeAudioSync: boolean;
  soundEffects: Record<SoundEffectKey, SoundEffectConfig>;
  animationsEnabled: boolean;
  startingRule: StartingRule;
}
