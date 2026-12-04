import { SaveManager } from '../services/SaveManager';

export type SoundCue = 'tap' | 'chisel' | 'splash' | 'bakery' | 'bell' | 'victory' | 'locked';

class FeedbackManagerService {
  private audioCtx: AudioContext | null = null;
  private muted: boolean;
  private ambientTimer: number | null = null;
  private ambientStep = 0;
  private ambientMode: 'map' | 'battle' = 'map';
  private ambientEraId = 0;

  constructor() {
    this.muted = SaveManager.isMuted();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    SaveManager.setMuted(this.muted);
    if (!this.muted) {
      this.getContext();
    }
    return this.muted;
  }

  public startAmbientMusic(mode: 'map' | 'battle' = 'map', eraMissionId = 0): void {
    this.ambientMode = mode;
    this.ambientEraId = eraMissionId;
    if (typeof window === 'undefined') return;
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }

    const mapMotif = [293.66, 369.99, 440.0, 493.88, 587.33, 493.88, 440.0, 369.99];
    const prehistoricMotif = [293.66, 440.0, 392.0, 440.0, 587.33, 440.0, 329.63, 293.66];
    const classicalArabMotif = [293.66, 369.99, 392.0, 440.0, 523.25, 493.88, 440.0, 369.99];
    const knightsMotif = [293.66, 349.23, 440.0, 493.88, 587.33, 440.0, 349.23, 293.66];
    const convoyMotif = [261.63, 349.23, 392.0, 523.25, 440.0, 392.0, 349.23, 261.63];

    const intervalMs = mode === 'map' ? 1450 : eraMissionId === 1 ? 1350 : 1150;

    this.ambientTimer = window.setInterval(() => {
      if (this.muted) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (!this.audioCtx || this.audioCtx.state !== 'running') return;

      const step = this.ambientStep++;
      const now = this.audioCtx.currentTime;

      if (this.ambientMode === 'map') {
        const freq = mapMotif[step % mapMotif.length];
        this.tone(this.audioCtx, freq, freq * 0.998, 0.45, 'triangle', 0.022, now);
        if (step % 2 === 1) {
          this.tone(this.audioCtx, freq * 1.5, freq * 1.5, 0.35, 'sine', 0.01, now + 0.04);
        }
        return;
      }

      if (this.ambientEraId === 1) {
        // 3600 BC: Prehistoric frame drum + bone flute fifths
        const freq = prehistoricMotif[step % prehistoricMotif.length];
        this.tone(this.audioCtx, 88, 52, 0.16, 'sine', 0.035, now);
        this.tone(this.audioCtx, freq, freq, 0.48, 'sine', 0.02, now + 0.05);
      } else if (this.ambientEraId === 3 || this.ambientEraId === 8) {
        // 1565–1566: Knights Dorian cadence + Mota church bell chime
        const freq = knightsMotif[step % knightsMotif.length];
        this.tone(this.audioCtx, freq, freq, 0.42, 'triangle', 0.024, now);
        if (step % 4 === 0) {
          this.tone(this.audioCtx, 880, 880, 0.55, 'sine', 0.015, now + 0.06);
        }
      } else if (this.ambientEraId === 4 || this.ambientEraId === 5) {
        // 1798–1942: Brisk cadence + Grand Harbour brass fourths
        const freq = convoyMotif[step % convoyMotif.length];
        this.tone(this.audioCtx, freq, freq, 0.36, 'triangle', 0.025, now);
        if (step % 2 === 0) {
          this.tone(this.audioCtx, 130.81, 110.0, 0.12, 'triangle', 0.02, now);
        }
      } else {
        // 218 BC – 870 AD: Mediterranean għana / oud arpeggio
        const freq = classicalArabMotif[step % classicalArabMotif.length];
        this.tone(this.audioCtx, freq, freq * 0.997, 0.44, 'triangle', 0.022, now);
      }
    }, intervalMs);
  }

  public stopAmbientMusic(): void {
    if (this.ambientTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public play(cue: SoundCue): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    switch (cue) {
      case 'tap':
        this.tone(ctx, 520, 620, 0.06, 'sine', 0.08, now);
        break;
      case 'chisel':
        this.tone(ctx, 880, 420, 0.07, 'triangle', 0.1, now);
        break;
      case 'splash':
        this.tone(ctx, 260, 140, 0.14, 'sine', 0.09, now);
        break;
      case 'bakery':
        this.tone(ctx, 660, 880, 0.12, 'triangle', 0.11, now);
        this.tone(ctx, 990, 1180, 0.16, 'sine', 0.1, now + 0.09);
        break;
      case 'bell':
        this.tone(ctx, 740, 740, 0.25, 'sine', 0.12, now);
        this.tone(ctx, 1110, 1110, 0.28, 'sine', 0.08, now + 0.08);
        break;
      case 'victory':
        this.tone(ctx, 523.25, 523.25, 0.14, 'triangle', 0.13, now);
        this.tone(ctx, 659.25, 659.25, 0.14, 'triangle', 0.13, now + 0.12);
        this.tone(ctx, 783.99, 1046.5, 0.3, 'triangle', 0.15, now + 0.24);
        break;
      case 'locked':
        this.tone(ctx, 220, 165, 0.14, 'sawtooth', 0.07, now);
        break;
    }
  }

  public vibrate(pattern: number | number[] = 18): void {
    if (this.muted || typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  private tone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const FeedbackManager = new FeedbackManagerService();
