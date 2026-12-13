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
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFrequency),
        now + duration
      );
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

// Futuristic resonant filter-swept laser synth for Cyber theme
function playLaserSweep(
  startFreq: number,
  endFreq: number,
  duration: number,
  volume: number,
  delay = 0,
  waveform: OscillatorType = 'sawtooth',
  filterStart = 4200,
  filterEnd = 340
): void {
  const ctx = getAudioContext();
  if (!ctx || volume <= 0) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = waveform;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      now + duration
    );

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(startFreq * 0.5, now);
    subOsc.frequency.exponentialRampToValueAtTime(
      Math.max(30, endFreq * 0.5),
      now + duration
    );

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(6.5, now);
    filter.frequency.setValueAtTime(filterStart, now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(120, filterEnd),
      now + duration
    );

    const peakGain = Math.max(0.001, Math.min(1, volume)) * 0.19;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + duration + 0.025);
    subOsc.stop(now + duration + 0.025);
  } catch {
    // Gracefully ignore browser audio restrictions
  }
}

// Shimmering harmonic bell chime synth for Galaxy theme
function playCosmicChime(
  fundamental: number,
  duration: number,
  volume: number,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx || volume <= 0) return;

  try {
    const now = ctx.currentTime + delay;
    const partials: { ratio: number; type: OscillatorType; weight: number; detune?: number }[] = [
      { ratio: 1, type: 'sine', weight: 0.62 },
      { ratio: 2, type: 'sine', weight: 0.24, detune: 4 },
      { ratio: 2.998, type: 'triangle', weight: 0.14, detune: -5 },
    ];

    partials.forEach((partial) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = partial.type;
      osc.frequency.setValueAtTime(fundamental * partial.ratio, now);
      if (partial.detune) {
        osc.detune.setValueAtTime(partial.detune, now);
      }

      const peak = Math.max(0.001, Math.min(1, volume)) * 0.22 * partial.weight;
      const tailDuration =
        partial.ratio > 1.5 ? duration * 0.72 : duration;

      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + tailDuration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + tailDuration + 0.03);
    });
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
    case 'cyberLaser':
      if (symbol === 'X') {
        playLaserSweep(1560, 240, 0.11, volume, 0, 'sawtooth', 4600, 380);
      } else {
        playLaserSweep(1040, 310, 0.11, volume * 0.92, 0, 'square', 3400, 460);
        playTone(1760, 0.06, 'sine', volume * 0.3, 0.02, 880);
      }
      break;
    case 'galaxyChime':
      if (symbol === 'X') {
        playCosmicChime(783.99, 0.28, volume, 0);
      } else {
        playCosmicChime(587.33, 0.3, volume, 0);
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
    case 'cyberLaser':
      playLaserSweep(1850, 680, 0.05, volume * 0.85, 0, 'sawtooth', 4200, 900);
      break;
    case 'galaxyChime':
      playCosmicChime(1174.66, 0.14, volume * 0.75, 0);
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
    case 'cyberLaser':
      playLaserSweep(280, 980, 0.15, volume * 0.85, 0, 'sawtooth', 700, 4800);
      playLaserSweep(1320, 660, 0.12, volume * 0.75, 0.11, 'square', 4000, 800);
      break;
    case 'galaxyChime':
      playCosmicChime(440, 0.28, volume * 0.85, 0);
      playCosmicChime(554.37, 0.3, volume * 0.85, 0.075);
      playCosmicChime(659.25, 0.34, volume * 0.85, 0.15);
      playCosmicChime(880, 0.4, volume * 0.85, 0.225);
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
    case 'cyberLaser': {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1567.98];
      notes.forEach((freq, idx) => {
        playLaserSweep(
          freq * 1.15,
          freq,
          0.16,
          volume * 0.85,
          idx * 0.075,
          'sawtooth',
          4800,
          950
        );
      });
      break;
    }
    case 'galaxyChime': {
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((freq, idx) => {
        playCosmicChime(freq, 0.42, volume * 0.9, idx * 0.08);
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
    case 'cyberLaser':
      playLaserSweep(720, 260, 0.15, volume * 0.8, 0, 'sawtooth', 3200, 420);
      playLaserSweep(480, 190, 0.2, volume * 0.8, 0.12, 'sawtooth', 2200, 260);
      break;
    case 'galaxyChime':
      playCosmicChime(523.25, 0.28, volume * 0.8, 0);
      playCosmicChime(493.88, 0.36, volume * 0.8, 0.14);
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
  const previewVol = Math.max(
    0.08,
    baseMaster * (config.volume > 0 ? config.volume : 0.7)
  );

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
