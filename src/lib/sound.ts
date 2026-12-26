import { contextoAudio } from './audio';

class TacticalAudio {
  public muted = false;
  private stepToggle = false;

  /** El AudioContext es el de toda la web (audio.ts): cada navegador solo deja abrir unos pocos. */
  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    return contextoAudio();
  }

  public unlock(): void {
    this.getContext();
  }

  private playNoise(duration: number, frequency: number, gainValue: number, type: BiquadFilterType = 'bandpass'): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    noise.stop(ctx.currentTime + duration);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainValue: number,
    wave: OscillatorType = 'sine',
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, start + duration);
    }

    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration);
  }

  public playVandal(): void {
    this.playNoise(0.11, 1300, 0.36, 'lowpass');
    this.playTone(195, 46, 0.095, 0.32, 'triangle');
  }

  public playPhantom(): void {
    this.playNoise(0.072, 2300, 0.19, 'bandpass');
    this.playTone(270, 92, 0.055, 0.15, 'sine');
  }

  public playFootstep(elevated = false): void {
    this.stepToggle = !this.stepToggle;
    const base = elevated ? 210 : 135;
    const f = this.stepToggle ? base : base * 1.12;
    this.playNoise(0.045, elevated ? 950 : 520, 0.08, 'bandpass');
    this.playTone(f, f * 0.52, 0.05, 0.09, 'triangle');
  }

  public playJump(): void {
    this.playNoise(0.055, 420, 0.07, 'lowpass');
    this.playTone(120, 175, 0.06, 0.07, 'sine');
  }

  public playLand(): void {
    this.playNoise(0.08, 380, 0.14, 'lowpass');
    this.playTone(145, 52, 0.085, 0.15, 'triangle');
  }

  public playEmptyClick(): void {
    this.playTone(1600, 900, 0.025, 0.12, 'square');
  }

  public playHeadshot(): void {
    this.playTone(1350, 980, 0.08, 0.22, 'sine');
    this.playTone(2100, 1600, 0.06, 0.1, 'triangle', 0.01);
  }

  public playBodyshot(): void {
    this.playTone(240, 120, 0.05, 0.15, 'triangle');
  }

  public playSpikeBeep(urgency: 0 | 1 | 2 | 3 = 0): void {
    const freqs = [1100, 1280, 1480, 1750];
    const durations = [0.09, 0.075, 0.06, 0.045];
    const f = freqs[urgency];
    this.playTone(f, f, durations[urgency], 0.16, 'sine');
  }

  public playDefuseStart(): void {
    this.playTone(880, 1320, 0.06, 0.14, 'sine');
  }

  public playHalfDefuse(): void {
    this.playTone(660, 660, 0.08, 0.16, 'triangle', 0);
    this.playTone(990, 990, 0.14, 0.18, 'triangle', 0.09);
  }

  public playDefuseComplete(): void {
    this.playTone(523, 523, 0.09, 0.15, 'sine', 0);
    this.playTone(659, 659, 0.09, 0.15, 'sine', 0.08);
    this.playTone(1046, 1046, 0.22, 0.18, 'sine', 0.16);
  }

  public playSpikeExplode(): void {
    this.playNoise(0.85, 320, 0.45, 'lowpass');
    this.playTone(90, 28, 0.7, 0.4, 'sawtooth');
  }

  /** El bot te ha visto y empieza a reaccionar. */
  public playBotAlert(): void {
    this.playTone(520, 700, 0.06, 0.1, 'square');
  }

  public playBotShot(): void {
    this.playNoise(0.09, 800, 0.16, 'lowpass');
  }

  public playHurt(): void {
    this.playTone(150, 70, 0.12, 0.22, 'sawtooth');
  }

  public playReload(): void {
    this.playTone(420, 300, 0.04, 0.09, 'square');
    this.playTone(300, 520, 0.05, 0.09, 'square', 0.16);
  }
}

export const sound = new TacticalAudio();
