class RetroSfxEngine {
  private ctx: AudioContext | null = null;

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      if (!this.ctx) this.ctx = new Ctor();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private beep(freq: number, duration: number, type: OscillatorType, volume = 0.04, delay = 0): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  public playTick(enabled: boolean): void {
    if (!enabled) return;
    this.beep(780, 0.028, 'square', 0.03);
  }

  public playTypeTick(enabled: boolean): void {
    if (!enabled) return;
    const pitch = 900 + Math.floor(Math.random() * 140) - 70;
    this.beep(pitch, 0.012, 'triangle', 0.014);
  }

  public playKeyClick(enabled: boolean): void {
    if (!enabled) return;
    this.beep(520, 0.018, 'triangle', 0.02);
  }

  public playChannelCut(enabled: boolean): void {
    if (!enabled) return;
    this.beep(180, 0.07, 'sawtooth', 0.035);
    this.beep(960, 0.05, 'square', 0.02, 0.04);
  }

  public playError(enabled: boolean): void {
    if (!enabled) return;
    this.beep(190, 0.09, 'square', 0.045, 0);
    this.beep(140, 0.12, 'square', 0.045, 0.09);
  }

  public playMissionClear(enabled: boolean): void {
    if (!enabled) return;
    this.beep(523.25, 0.09, 'square', 0.04, 0);
    this.beep(659.25, 0.09, 'square', 0.04, 0.08);
    this.beep(783.99, 0.09, 'square', 0.04, 0.16);
    this.beep(1046.5, 0.2, 'square', 0.05, 0.24);
  }

  public playJump(enabled: boolean): void {
    if (!enabled) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.11);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playHappy(enabled: boolean): void {
    if (!enabled) return;
    this.beep(659.25, 0.075, 'triangle', 0.035, 0);
    this.beep(987.77, 0.11, 'triangle', 0.035, 0.07);
  }

  public playSad(enabled: boolean): void {
    if (!enabled) return;
    this.beep(329.63, 0.09, 'triangle', 0.035, 0);
    this.beep(261.63, 0.09, 'triangle', 0.035, 0.09);
    this.beep(196.0, 0.15, 'triangle', 0.035, 0.18);
  }

  public playBrewStart(enabled: boolean): void {
    if (!enabled) return;
    this.beep(110, 0.08, 'sawtooth', 0.025, 0);
    this.beep(146.83, 0.08, 'triangle', 0.025, 0.07);
  }

  public playCoffeeReady(enabled: boolean): void {
    if (!enabled) return;
    this.beep(783.99, 0.07, 'triangle', 0.035, 0);
    this.beep(1046.5, 0.12, 'triangle', 0.04, 0.07);
  }

  public playCaffeineBoost(enabled: boolean): void {
    if (!enabled) return;
    this.beep(523.25, 0.06, 'square', 0.03, 0);
    this.beep(659.25, 0.06, 'square', 0.03, 0.055);
    this.beep(783.99, 0.06, 'square', 0.03, 0.11);
    this.beep(1046.5, 0.08, 'square', 0.035, 0.165);
    this.beep(1318.51, 0.14, 'square', 0.04, 0.22);
  }
}

export const sfx = new RetroSfxEngine();
