import {
  PlayerSymbol,
  SoundEffectConfig,
  SoundEffectKey,
  SoundProfile,
} from '../types/game';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0,
  endFrequency?: number
): void {
  const ctx = getAudioContext();
  if (!ctx || volume <= 0) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    }

    const clampedVolume = Math.max(0.001, Math.min(1, volume)) * 0.24;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(clampedVolume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Gracefully ignore browser audio restrictions
  }
}

function getEffectiveVolume(
  masterEnabled: boolean,
  masterVolume: number,
  config?: SoundEffectConfig
): number {
  if (!masterEnabled) return 0;
  if (config && !config.enabled) return 0;
  const effectVol = config ? config.volume : 1;
  return Math.max(0, Math.min(1, masterVolume * effectVol));
}

function triggerMoveTone(
  symbol: PlayerSymbol,
  volume: number,
  profile: SoundProfile
): void {
  if (volume <= 0) return;
  switch (profile) {
    case 'classic':
      if (symbol === 'X') {
        playTone(480, 0.09, 'triangle', volume, 0, 620);
      } else {
        playTone(390, 0.1, 'sine', volume, 0, 510);
      }
      break;
    case 'crystal':
      if (symbol === 'X') {
        playTone(880, 0.09, 'sine', volume * 0.85, 0, 1174.66);
      } else {
        playTone(698.46, 0.1, 'sine', volume * 0.85, 0, 932.33);
      }
      break;
    case 'warm':
      if (symbol === 'X') {
        playTone(320, 0.11, 'sine', volume, 0, 410);
      } else {
        playTone(260, 0.12, 'triangle', volume * 0.9, 0, 330);
      }
      break;
    case 'arcade':
      if (symbol === 'X') {
        playTone(540, 0.07, 'square', volume * 0.42, 0, 780);
      } else {
        playTone(420, 0.07, 'square', volume * 0.42, 0, 600);
      }
      break;
  }
}

function triggerClickTone(volume: number, profile: SoundProfile): void {
  if (volume <= 0) return;
  switch (profile) {
    case 'classic':
      playTone(640, 0.045, 'sine', volume * 0.7, 0, 480);
      break;
    case 'crystal':
      playTone(1120, 0.04, 'sine', volume * 0.6, 0, 880);
      break;
    case 'warm':
      playTone(360, 0.05, 'triangle', volume * 0.75, 0, 290);
      break;
    case 'arcade':
      playTone(760, 0.038, 'square', volume * 0.36, 0, 520);
      break;
  }
}

function triggerStartTone(volume: number, profile: SoundProfile): void {
  if (volume <= 0) return;
  switch (profile) {
    case 'classic':
      playTone(440, 0.09, 'sine', volume * 0.8, 0);
      playTone(554.37, 0.1, 'sine', volume * 0.8, 0.07);
      playTone(659.25, 0.14, 'sine', volume * 0.8, 0.14);
      break;
    case 'crystal':
      playTone(587.33, 0.1, 'sine', volume * 0.75, 0);
      playTone(880, 0.12, 'sine', volume * 0.75, 0.07);
      playTone(1174.66, 0.18, 'sine', volume * 0.75, 0.14);
      break;
    case 'warm':
      playTone(293.66, 0.11, 'triangle', volume * 0.85, 0);
      playTone(369.99, 0.12, 'triangle', volume * 0.85, 0.08);
      playTone(440, 0.16, 'triangle', volume * 0.85, 0.16);
      break;
    case 'arcade':
      playTone(440, 0.07, 'square', volume * 0.4, 0);
      playTone(554.37, 0.07, 'square', volume * 0.4, 0.065);
      playTone(880, 0.12, 'square', volume * 0.4, 0.13);
      break;
  }
}

function triggerVictoryTone(volume: number, profile: SoundProfile): void {
  if (volume <= 0) return;
  switch (profile) {
    case 'classic': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        playTone(freq, 0.22, 'triangle', volume * 0.85, idx * 0.085);
      });
      break;
    }
    case 'crystal': {
      const notes = [659.25, 830.61, 987.77, 1318.51];
      notes.forEach((freq, idx) => {
        playTone(freq, 0.24, 'sine', volume * 0.8, idx * 0.08);
      });
      break;
    }
    case 'warm': {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((freq, idx) => {
        playTone(freq, 0.25, 'sine', volume * 0.9, idx * 0.095);
      });
      break;
    }
    case 'arcade': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        playTone(freq, 0.14, 'square', volume * 0.42, idx * 0.075);
      });
      break;
    }
  }
}

function triggerDrawTone(volume: number, profile: SoundProfile): void {
  if (volume <= 0) return;
  switch (profile) {
    case 'classic':
      playTone(392, 0.14, 'sine', volume * 0.75, 0);
      playTone(349.23, 0.2, 'sine', volume * 0.75, 0.12);
      break;
    case 'crystal':
      playTone(587.33, 0.14, 'sine', volume * 0.7, 0);
      playTone(523.25, 0.2, 'sine', volume * 0.7, 0.12);
      break;
    case 'warm':
      playTone(293.66, 0.16, 'triangle', volume * 0.8, 0);
      playTone(261.63, 0.22, 'triangle', volume * 0.8, 0.13);
      break;
    case 'arcade':
      playTone(392, 0.1, 'square', volume * 0.4, 0);
      playTone(329.63, 0.16, 'square', volume * 0.4, 0.1);
      break;
  }
}

export function playMoveSound(
  symbol: PlayerSymbol,
  enabled: boolean,
  volume: number,
  config?: SoundEffectConfig
): void {
  const effective = getEffectiveVolume(enabled, volume, config);
  triggerMoveTone(symbol, effective, config?.profile ?? 'classic');
}

export function playButtonClickSound(
  enabled: boolean,
  volume: number,
  config?: SoundEffectConfig
): void {
  const effective = getEffectiveVolume(enabled, volume, config);
  triggerClickTone(effective, config?.profile ?? 'classic');
}

export function playGameStartSound(
  enabled: boolean,
  volume: number,
  config?: SoundEffectConfig
): void {
  const effective = getEffectiveVolume(enabled, volume, config);
  triggerStartTone(effective, config?.profile ?? 'classic');
}

export function playVictorySound(
  enabled: boolean,
  volume: number,
  config?: SoundEffectConfig
): void {
  const effective = getEffectiveVolume(enabled, volume, config);
  triggerVictoryTone(effective, config?.profile ?? 'classic');
}

export function playDrawSound(
  enabled: boolean,
  volume: number,
  config?: SoundEffectConfig
): void {
  const effective = getEffectiveVolume(enabled, volume, config);
  triggerDrawTone(effective, config?.profile ?? 'classic');
}

export function previewSoundEffect(
  effect: SoundEffectKey,
  masterVolume: number,
  config: SoundEffectConfig,
  previewSymbol: PlayerSymbol = 'X'
): void {
  const baseMaster = masterVolume > 0 ? masterVolume : 0.7;
  const previewVol = Math.max(0.08, baseMaster * (config.volume > 0 ? config.volume : 0.7));

  switch (effect) {
    case 'move':
      triggerMoveTone(previewSymbol, previewVol, config.profile);
      break;
    case 'click':
      triggerClickTone(previewVol, config.profile);
      break;
    case 'start':
      triggerStartTone(previewVol, config.profile);
      break;
    case 'victory':
      triggerVictoryTone(previewVol, config.profile);
      break;
    case 'draw':
      triggerDrawTone(previewVol, config.profile);
      break;
  }
}
