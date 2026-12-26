class TelemetryAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Subtle ECG telemetry R-wave blip */
  public playQrsTick(): void {
    this.playTone(880, 0.055, 'sine', 0.035);
  }

  /** Crisp mechanical caliper / UI toggle tick */
  public playClick(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playTone(540 * jitter, 0.04, 'triangle', 0.04);
  }

  /** Visual clue illumination harmonic */
  public playClueReveal(): void {
    this.playTone(523.25, 0.11, 'sine', 0.05, 0);
    this.playTone(783.99, 0.16, 'sine', 0.055, 0.06);
  }

  /** Warm clinical confirmation chord on correct diagnosis */
  public playCorrect(streak = 1): void {
    const pitchBoost = Math.min(streak - 1, 5) * 28;
    this.playTone(587.33 + pitchBoost, 0.12, 'sine', 0.075, 0);
    this.playTone(880 + pitchBoost, 0.22, 'sine', 0.085, 0.08);
  }

  /** Low bedside telemetry double-alert on wrong diagnosis */
  public playWrong(): void {
    this.playTone(235, 0.14, 'sawtooth', 0.055, 0);
    this.playTone(190, 0.22, 'sawtooth', 0.06, 0.13);
  }

  /** Celebratory triad on Shift Clear */
  public playVictory(): void {
    this.playTone(523.25, 0.14, 'sine', 0.07, 0);
    this.playTone(659.25, 0.14, 'sine', 0.07, 0.11);
    this.playTone(783.99, 0.16, 'sine', 0.075, 0.22);
    this.playTone(1046.5, 0.34, 'sine', 0.085, 0.33);
  }

  /** Defeat descending clinical alarm */
  public playDefeat(): void {
    this.playTone(330, 0.2, 'triangle', 0.07, 0);
    this.playTone(261.63, 0.22, 'triangle', 0.07, 0.18);
    this.playTone(196, 0.38, 'triangle', 0.075, 0.36);
  }
}

export const telemetryAudio = new TelemetryAudioEngine();
