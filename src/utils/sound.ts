/**
 * Web Audio API を使った軽量・アセット不要のボードゲーム効果音ジェネレーター
 * ミュート設定に対応し、ブラウザの自動再生制限でもエラーにならないよう安全に保護しています。
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDiceTick() {
    this.playTone(300 + Math.random() * 240, 0.04, 'square', 0.07, 0);
  }

  playDiceRoll() {
    const freqs = [280, 340, 410, 320, 460, 520];
    freqs.forEach((f, i) => this.playTone(f, 0.055, 'square', 0.075, i * 0.055));
  }

  /** サイコロが「ドン！」と大きく弾んで止まる効果音 */
  playDiceStop() {
    this.playTone(170, 0.14, 'triangle', 0.22, 0);
    this.playTone(523.25, 0.12, 'triangle', 0.16, 0.04);
    this.playTone(783.99, 0.18, 'sine', 0.15, 0.09);
  }

  /** 1マスずつ「ポン」と跳ねる効果音 */
  playStep() {
    this.playTone(460, 0.055, 'sine', 0.14, 0);
    this.playTone(690, 0.08, 'triangle', 0.12, 0.045);
  }

  playBlue() {
    this.playTone(523.25, 0.12, 'triangle', 0.15, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.15, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.16, 0.18);
  }

  playRed() {
    this.playTone(392, 0.12, 'sawtooth', 0.08, 0);
    this.playTone(349.23, 0.14, 'sawtooth', 0.08, 0.11);
    this.playTone(523.25, 0.18, 'triangle', 0.12, 0.24);
  }

  playCard() {
    this.playTone(587.33, 0.09, 'sine', 0.14, 0);
    this.playTone(880, 0.18, 'sine', 0.14, 0.08);
  }

  playFanfare() {
    const notes = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 659.25, d: 0.12, t: 0.1 },
      { f: 783.99, d: 0.12, t: 0.2 },
      { f: 1046.5, d: 0.35, t: 0.32 },
    ];
    notes.forEach((n) => this.playTone(n.f, n.d, 'triangle', 0.16, n.t));
  }

  playDrumroll() {
    for (let i = 0; i < 10; i++) {
      this.playTone(180 + (i % 2) * 35, 0.05, 'triangle', 0.09, i * 0.065);
    }
    this.playTone(880, 0.32, 'triangle', 0.16, 0.7);
  }
}

export const sound = new SoundManager();
