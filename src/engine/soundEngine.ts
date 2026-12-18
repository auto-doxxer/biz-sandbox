import type { CharacterId } from '../types/story.ts';

export type BgmTrack = 'calm' | 'tense' | 'none';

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
        // Silently mark unavailable if user hasn't dropped the MP3 into public/audio/ yet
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

    // Smooth ~600ms crossfade between calm & tense MP3 tracks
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

  // ==================== LOW-LEVEL SYNTH HELPER ====================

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
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.endFreq), now + opts.duration);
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

  // ==================== CHARACTER VOICE BLIPS (UNDERTALE-STYLE) ====================

  public playCharacterVoice(speaker: CharacterId): void {
    if (this.muted) return;
    const nowMs = performance.now();
    // Rate-limit blips slightly so fast typewriter feels snappy & rhythmic, never harsh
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
      gain: 0.075,
      delay: 0,
      filterFreq: 620,
    });
    this.playTone({
      freq: 185,
      endFreq: 155,
      wave: 'sawtooth',
      duration: 0.22,
      gain: 0.075,
      delay: 0.11,
      filterFreq: 520,
    });
  }

  /** Papers, Please-inspired heavy warm paper/calendar stamp thump. */
  public playMonthStamp(): void {
    if (this.muted) return;
    this.playTone({
      freq: 150,
      endFreq: 58,
      wave: 'triangle',
      duration: 0.16,
      gain: 0.16,
      filterFreq: 420,
    });
    this.playTone({
      freq: 310,
      endFreq: 180,
      wave: 'sine',
      duration: 0.07,
      gain: 0.07,
      delay: 0.02,
      filterFreq: 900,
    });
  }

  /** Retro TV click/power-on chime. */
  public playTvOn(): void {
    if (this.muted) return;
    this.playTone({
      freq: 320,
      endFreq: 860,
      wave: 'sine',
      duration: 0.11,
      gain: 0.08,
      filterFreq: 2000,
    });
  }

  /** Soft swoosh as Morning Café TV docks into the Wall TV. */
  public playTvDock(): void {
    if (this.muted) return;
    this.playTone({
      freq: 620,
      endFreq: 240,
      wave: 'sine',
      duration: 0.22,
      gain: 0.075,
      filterFreq: 1400,
    });
  }

  /** Gentle cash-register coin chime when paying advice or settling a month. */
  public playCoin(): void {
    if (this.muted) return;
    this.playTone({ freq: 987.77, wave: 'sine', duration: 0.09, gain: 0.09, delay: 0 });
    this.playTone({ freq: 1318.51, wave: 'sine', duration: 0.2, gain: 0.095, delay: 0.075 });
  }

  /** Warm smartphone incoming text chime when Mom & Dad message you. */
  public playPhoneBuzz(): void {
    if (this.muted) return;
    this.playTone({ freq: 698.46, wave: 'sine', duration: 0.11, gain: 0.09, delay: 0 });
    this.playTone({ freq: 880.0, wave: 'sine', duration: 0.16, gain: 0.095, delay: 0.11 });
  }

  /** Crisp soft bubble pop when a chat message appears or sends in the smartphone. */
  public playMessagePop(): void {
    if (this.muted) return;
    this.playTone({
      freq: 420,
      endFreq: 680,
      wave: 'sine',
      duration: 0.065,
      gain: 0.075,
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
          gain: 0.09,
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
          gain: 0.09,
          delay: i * 0.14,
          filterFreq: 1100,
        });
      });
    }
  }

  /** Dreamy reverse-shimmer sweep when rewinding back to July 1, 2021. */
  public playTimeLoopRewind(): void {
    if (this.muted) return;
    const notes = [587.33, 523.25, 440.0, 392.0, 523.25, 783.99];
    notes.forEach((n, i) => {
      this.playTone({
        freq: n,
        endFreq: n * 1.06,
        wave: 'sine',
        duration: 0.18,
        gain: 0.085,
        delay: i * 0.065,
        filterFreq: 2400,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
