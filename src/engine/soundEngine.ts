import type { CharacterId } from '../types/story.ts';

export type BgmTrack = 'calm' | 'tense' | 'none';
export type CafeAmbienceType = 'door-chime' | 'espresso-brew' | 'cup-clink';

interface VoiceProfile {
  baseFreq: number;
  wave: OscillatorType;
  duration: number;
  gain: number;
  filterFreq: number;
}

/**
 * Undertale / Animal Crossing-inspired voice blip profiles:
 * Higher soft pitches for female characters, warmer lower pitches for male characters.
 */
const CHARACTER_VOICE_PROFILES: Record<CharacterId, VoiceProfile> = {
  // Female voices (higher pitch)
  maya: { baseFreq: 425, wave: 'triangle', duration: 0.052, gain: 0.095, filterFreq: 1800 },
  rosa: { baseFreq: 475, wave: 'sine', duration: 0.055, gain: 0.095, filterFreq: 2100 },
  mom: { baseFreq: 520, wave: 'sine', duration: 0.055, gain: 0.09, filterFreq: 2200 },
  // Male voices (lower pitch)
  hale: { baseFreq: 175, wave: 'sawtooth', duration: 0.062, gain: 0.065, filterFreq: 680 },
  dad: { baseFreq: 205, wave: 'triangle', duration: 0.06, gain: 0.1, filterFreq: 950 },
  dev: { baseFreq: 252, wave: 'triangle', duration: 0.052, gain: 0.095, filterFreq: 1200 },
  sam: { baseFreq: 274, wave: 'triangle', duration: 0.052, gain: 0.095, filterFreq: 1350 },
  jake: { baseFreq: 312, wave: 'square', duration: 0.045, gain: 0.055, filterFreq: 1300 },
  // Player (Shop Owner) — balanced neutral pitch
  boss: { baseFreq: 340, wave: 'triangle', duration: 0.048, gain: 0.09, filterFreq: 1600 },
};

const BGM_URLS: Record<'calm' | 'tense', string> = {
  calm: '/audio/bgm-calm.mp3',
  tense: '/audio/bgm-tense.mp3',
};

const BGM_TARGET_VOLUME = 0.28;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;
  private lastHoverAt = 0;
  private lastVoiceAt = 0;

  private activeTrack: BgmTrack = 'none';
  private audioElements: Partial<Record<'calm' | 'tense', HTMLAudioElement>> = {};
  private audioUnavailable: Partial<Record<'calm' | 'tense', boolean>> = {};
  private fadeTimer: number | null = null;
  private listeners = new Set<(muted: boolean) => void>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
    return this.ctx;
  }

  /** Call on first user click (e.g., Title Screen Start) to satisfy browser autoplay rules. */
  public unlock(): void {
    this.ensureContext();
    if (this.activeTrack !== 'none' && !this.muted) {
      this.syncBgmPlayback();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public subscribe(fn: (muted: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    for (const fn of this.listeners) fn(this.muted);
    this.syncBgmPlayback();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  // ==================== BGM (MP3 Drop-In Ready: public/audio/bgm-calm.mp3 & bgm-tense.mp3) ====================

  private getOrCreateAudio(track: 'calm' | 'tense'): HTMLAudioElement | null {
    if (typeof window === 'undefined' || this.audioUnavailable[track]) return null;
    if (!this.audioElements[track]) {
      const el = new Audio(BGM_URLS[track]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      el.addEventListener('error', () => {
        this.audioUnavailable[track] = true;
      });
      this.audioElements[track] = el;
    }
    return this.audioElements[track] ?? null;
  }

  public setBgm(track: BgmTrack): void {
    if (this.activeTrack === track) return;
    this.activeTrack = track;
    if (this.unlocked) {
      this.syncBgmPlayback();
    }
  }

  private syncBgmPlayback(): void {
    if (typeof window === 'undefined') return;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    const tracks: Array<'calm' | 'tense'> = ['calm', 'tense'];
    for (const t of tracks) {
      const el = this.getOrCreateAudio(t);
      if (!el) continue;
      if (!this.muted && this.activeTrack === t && this.unlocked) {
        if (el.paused) {
          void el.play().catch(() => {
            // Autoplay or missing file — ignore quietly
          });
        }
      }
    }

    this.fadeTimer = window.setInterval(() => {
      let done = true;
      for (const t of tracks) {
        const el = this.audioElements[t];
        if (!el || this.audioUnavailable[t]) continue;
        const target = !this.muted && this.activeTrack === t ? BGM_TARGET_VOLUME : 0;
        const diff = target - el.volume;
        if (Math.abs(diff) <= 0.025) {
          el.volume = target;
          if (target === 0 && !el.paused) {
            el.pause();
          }
        } else {
          el.volume = Math.max(0, Math.min(1, el.volume + Math.sign(diff) * 0.025));
          done = false;
        }
      }
      if (done && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 45);
  }

  // ==================== LOW-LEVEL SYNTH HELPERS ====================

  private playTone(opts: {
    freq: number;
    endFreq?: number;
    wave?: OscillatorType;
    duration: number;
    gain: number;
    delay?: number;
    filterFreq?: number;
  }): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = opts.wave ?? 'triangle';
    osc.frequency.setValueAtTime(opts.freq, now);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.endFreq), now + opts.duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterFreq ?? 2400, now);

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(opts.gain, now + Math.min(0.012, opts.duration * 0.25));
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + opts.duration + 0.02);
  }

  private playNoise(opts: {
    duration: number;
    gain: number;
    delay?: number;
    filterType?: BiquadFilterType;
    filterFreq: number;
    filterEndFreq?: number;
    q?: number;
    attack?: number;
  }): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + (opts.delay ?? 0);
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(opts.filterFreq, now);
    if (opts.filterEndFreq && opts.filterEndFreq !== opts.filterFreq) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, opts.filterEndFreq),
        now + opts.duration,
      );
    }
    if (opts.q) filter.Q.setValueAtTime(opts.q, now);

    const gainNode = ctx.createGain();
    const atk = opts.attack ?? Math.min(0.02, opts.duration * 0.25);
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(opts.gain, now + atk);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    src.start(now);
    src.stop(now + opts.duration + 0.02);
  }

  // ==================== CHARACTER VOICE BLIPS (UNDERTALE-STYLE) ====================

  public playCharacterVoice(speaker: CharacterId): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastVoiceAt < 52) return;
    this.lastVoiceAt = nowMs;

    const profile = CHARACTER_VOICE_PROFILES[speaker] ?? CHARACTER_VOICE_PROFILES.boss;
    const jitter = 0.94 + Math.random() * 0.12;
    const freq = profile.baseFreq * jitter;

    this.playTone({
      freq,
      endFreq: freq * (speaker === 'hale' ? 0.95 : 1.02),
      wave: profile.wave,
      duration: profile.duration,
      gain: profile.gain,
      filterFreq: profile.filterFreq,
    });
  }

  // ==================== CONTEXTUAL CAFE AMBIENCE (START OF MONTH) ====================

  /**
   * Plays a brief cozy cafe ambience cue as a month opens:
   * - 'door-chime': brass shop door bell when a customer/guest enters (Rosa, Dev, Hale/Jake entrance)
   * - 'espresso-brew': warm hissing espresso steam wand pour for quiet staff mornings
   * - 'cup-clink': delicate ceramic cup & spoon clink behind the counter
   */
  public playCafeAmbience(type: CafeAmbienceType): void {
    if (this.muted) return;

    if (type === 'door-chime') {
      // Classic cozy brass café door chime (warm 2-bell ring + faint wooden latch)
      this.playNoise({
        duration: 0.055,
        gain: 0.08,
        filterType: 'lowpass',
        filterFreq: 520,
      });
      this.playTone({
        freq: 1174.66, // D6
        wave: 'sine',
        duration: 0.42,
        gain: 0.11,
        delay: 0.04,
        filterFreq: 3200,
      });
      this.playTone({
        freq: 1760.0, // A6 subtle harmonic shimmer
        wave: 'sine',
        duration: 0.3,
        gain: 0.04,
        delay: 0.05,
        filterFreq: 3800,
      });
      this.playTone({
        freq: 880.0, // A5
        wave: 'sine',
        duration: 0.55,
        gain: 0.105,
        delay: 0.21,
        filterFreq: 2800,
      });
      return;
    }

    if (type === 'espresso-brew') {
      // Warm steam-wand hiss + gentle espresso pour swell
      this.playNoise({
        duration: 0.95,
        gain: 0.095,
        filterType: 'bandpass',
        filterFreq: 1900,
        filterEndFreq: 2900,
        q: 1.4,
        attack: 0.18,
      });
      this.playNoise({
        duration: 0.65,
        gain: 0.055,
        delay: 0.2,
        filterType: 'lowpass',
        filterFreq: 640,
        attack: 0.12,
      });
      return;
    }

    // 'cup-clink': warm ceramic cup placed on saucer + spoon clink
    this.playTone({
      freq: 2150,
      endFreq: 2040,
      wave: 'sine',
      duration: 0.11,
      gain: 0.08,
      delay: 0,
      filterFreq: 3600,
    });
    this.playTone({
      freq: 2980,
      endFreq: 2860,
      wave: 'sine',
      duration: 0.16,
      gain: 0.065,
      delay: 0.13,
      filterFreq: 4200,
    });
    this.playTone({
      freq: 1480,
      wave: 'triangle',
      duration: 0.07,
      gain: 0.05,
      delay: 0.26,
      filterFreq: 2200,
    });
  }

  // ==================== UI & GAMEPLAY SFX ====================

  public playHover(): void {
    if (this.muted || !this.unlocked) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 50) return;
    this.lastHoverAt = nowMs;

    this.playTone({
      freq: 640,
      endFreq: 760,
      wave: 'sine',
      duration: 0.032,
      gain: 0.045,
      filterFreq: 1800,
    });
  }

  public playClick(): void {
    if (this.muted) return;
    this.playTone({
      freq: 480,
      endFreq: 390,
      wave: 'triangle',
      duration: 0.045,
      gain: 0.08,
      filterFreq: 1600,
    });
  }

  /** Warm ascending chime for correct quiz/napkin/phone answers & smart decisions. */
  public playCorrect(): void {
    if (this.muted) return;
    this.playTone({ freq: 523.25, wave: 'triangle', duration: 0.14, gain: 0.11, delay: 0 });
    this.playTone({ freq: 659.25, wave: 'triangle', duration: 0.16, gain: 0.11, delay: 0.075 });
    this.playTone({ freq: 783.99, wave: 'sine', duration: 0.24, gain: 0.12, delay: 0.15 });
  }

  /** Gentle muted minor thud for wrong answers & trap decisions. */
  public playWrong(): void {
    if (this.muted) return;
    this.playTone({
      freq: 230,
      endFreq: 205,
      wave: 'sawtooth',
      duration: 0.14,
      gain: 0.085,
      delay: 0,
      filterFreq: 620,
    });
    this.playTone({
      freq: 185,
      endFreq: 155,
      wave: 'sawtooth',
      duration: 0.24,
      gain: 0.085,
      delay: 0.11,
      filterFreq: 520,
    });
  }

  /**
   * Amplified Papers, Please-inspired heavy rubber stamp & crisp paper impact
   * when transitioning to a new Month/Year.
   */
  public playMonthStamp(): void {
    if (this.muted) return;
    // Deep punchy desk/stamp sub-thump
    this.playTone({
      freq: 175,
      endFreq: 48,
      wave: 'triangle',
      duration: 0.24,
      gain: 0.34,
      filterFreq: 480,
    });
    // Crisp tactile ink-stamp wood knock
    this.playTone({
      freq: 360,
      endFreq: 140,
      wave: 'sine',
      duration: 0.09,
      gain: 0.19,
      delay: 0.01,
      filterFreq: 1100,
    });
    // Paper slap transient
    this.playNoise({
      duration: 0.085,
      gain: 0.17,
      filterType: 'bandpass',
      filterFreq: 900,
      q: 0.9,
      attack: 0.004,
    });
  }

  /** Retro CRT TV power-on click + brief warm static burst. */
  public playTvOn(): void {
    if (this.muted) return;
    this.playNoise({
      duration: 0.075,
      gain: 0.09,
      filterType: 'bandpass',
      filterFreq: 2600,
      q: 1.2,
    });
    this.playTone({
      freq: 300,
      endFreq: 920,
      wave: 'sine',
      duration: 0.13,
      gain: 0.095,
      delay: 0.02,
      filterFreq: 2200,
    });
  }

  /** Soft air whoosh as Morning Café TV flies and docks into the Wall TV. */
  public playTvDock(): void {
    if (this.muted) return;
    this.playNoise({
      duration: 0.24,
      gain: 0.07,
      filterType: 'bandpass',
      filterFreq: 1800,
      filterEndFreq: 520,
      q: 1.6,
    });
    this.playTone({
      freq: 620,
      endFreq: 230,
      wave: 'sine',
      duration: 0.22,
      gain: 0.08,
      filterFreq: 1400,
    });
  }

  /** Bright ascending double coin chime for cash GAIN / profitable month (+$). */
  public playCoinGain(): void {
    if (this.muted) return;
    this.playTone({ freq: 987.77, wave: 'sine', duration: 0.09, gain: 0.1, delay: 0 });
    this.playTone({ freq: 1318.51, wave: 'sine', duration: 0.16, gain: 0.105, delay: 0.07 });
    this.playTone({ freq: 1975.53, wave: 'sine', duration: 0.22, gain: 0.06, delay: 0.13 });
  }

  /** Distinct lower descending coin clink for cash SPEND / loss (-$). */
  public playCoinSpend(): void {
    if (this.muted) return;
    this.playTone({
      freq: 659.25,
      endFreq: 587.33,
      wave: 'triangle',
      duration: 0.09,
      gain: 0.1,
      delay: 0,
      filterFreq: 1800,
    });
    this.playTone({
      freq: 493.88,
      endFreq: 415.3,
      wave: 'triangle',
      duration: 0.17,
      gain: 0.095,
      delay: 0.085,
      filterFreq: 1300,
    });
  }

  /** Backward-compatible neutral coin helper. */
  public playCoin(): void {
    this.playCoinGain();
  }

  /** Warm smartphone incoming text chime when Mom & Dad message you. */
  public playPhoneBuzz(): void {
    if (this.muted) return;
    this.playTone({ freq: 698.46, wave: 'sine', duration: 0.11, gain: 0.11, delay: 0 });
    this.playTone({ freq: 880.0, wave: 'sine', duration: 0.18, gain: 0.115, delay: 0.11 });
  }

  /** Crisp soft bubble pop when a chat message appears or sends in the smartphone. */
  public playMessagePop(): void {
    if (this.muted) return;
    this.playTone({
      freq: 420,
      endFreq: 680,
      wave: 'sine',
      duration: 0.065,
      gain: 0.08,
      filterFreq: 1900,
    });
  }

  /** Ending chord: warm major triumph for Win, melancholic minor for Fail. */
  public playEnding(passed: boolean): void {
    if (this.muted) return;
    if (passed) {
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
      notes.forEach((n, i) => {
        this.playTone({
          freq: n,
          wave: 'triangle',
          duration: 0.55,
          gain: 0.1,
          delay: i * 0.09,
          filterFreq: 2200,
        });
      });
    } else {
      const notes = [293.66, 261.63, 220.0, 174.61];
      notes.forEach((n, i) => {
        this.playTone({
          freq: n,
          wave: 'triangle',
          duration: 0.5,
          gain: 0.1,
          delay: i * 0.14,
          filterFreq: 1100,
        });
      });
    }
  }

  /** Dreamy reverse-shimmer sweep when rewinding back to July 1, 2021. */
  public playTimeLoopRewind(): void {
    if (this.muted) return;
    this.playNoise({
      duration: 0.35,
      gain: 0.075,
      filterType: 'bandpass',
      filterFreq: 600,
      filterEndFreq: 2600,
      q: 1.8,
      attack: 0.12,
    });
    const notes = [587.33, 523.25, 440.0, 392.0, 523.25, 783.99];
    notes.forEach((n, i) => {
      this.playTone({
        freq: n,
        endFreq: n * 1.06,
        wave: 'sine',
        duration: 0.18,
        gain: 0.09,
        delay: i * 0.065,
        filterFreq: 2400,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
