import { SaveManager } from '../services/SaveManager';

export type SoundCue = 'tap' | 'chisel' | 'splash' | 'bakery' | 'bell' | 'victory' | 'locked';

class FeedbackManagerService {
  private audioCtx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted = SaveManager.isMuted();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    SaveManager.setMuted(this.muted);
    return this.muted;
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
