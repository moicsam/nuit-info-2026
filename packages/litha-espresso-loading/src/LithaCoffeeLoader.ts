import { PIXEL_GRID_SIZE, renderPixelMachineFrame } from './pixelMachine';
import { DRINK_PRESETS, HUMOROUS_MESSAGES_FR, LITHA_BRAND_THEME } from './presets';
import type {
  DrinkType,
  LithaLoaderController,
  LithaLoaderOptions,
  LithaLoaderState,
} from './types';

function shouldReduceMotion(mode: LithaLoaderOptions['reducedMotion']): boolean {
  if (mode === 'always') return true;
  if (mode === 'never') return false;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function playReadyChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(784, t);
    osc.frequency.setValueAtTime(1046.5, t + 0.08);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  } catch {
    // Audio playback skipped when blocked or unavailable
  }
}

export class LithaCoffeeLoader implements LithaLoaderController {
  private defaults: LithaLoaderOptions;
  private options: LithaLoaderOptions;
  private state: LithaLoaderState;

  private rootEl: HTMLDivElement | null = null;
  private titleEl: HTMLElement | null = null;
  private msgEl: HTMLElement | null = null;
  private barFillEl: HTMLDivElement | null = null;
  private statusEl: HTMLElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private closeBtnEl: HTMLButtonElement | null = null;

  private frame = 0;
  private rafId: number | null = null;
  private msgTimerId: number | null = null;
  private keyListener: ((e: KeyboardEvent) => void) | null = null;

  constructor(defaultOptions: LithaLoaderOptions = {}) {
    this.defaults = { ...defaultOptions };
    this.options = { ...defaultOptions };
    const drink = defaultOptions.drink ?? 'espresso';
    this.state = {
      isOpen: false,
      drink,
      progress: defaultOptions.progress ?? null,
      message: defaultOptions.message ?? HUMOROUS_MESSAGES_FR[0],
      completed: false,
      sound: Boolean(defaultOptions.sound),
    };
  }

  public start(options: LithaLoaderOptions = {}): void {
    this.options = { ...this.defaults, ...options };
    const drink = this.options.drink ?? this.state.drink;
    this.state = {
      isOpen: true,
      drink,
      progress: this.options.progress ?? null,
      message: this.options.message ?? HUMOROUS_MESSAGES_FR[0],
      completed: false,
      sound: Boolean(this.options.sound),
    };
    this.mountDom();
    this.syncDom();
    this.startLoops();
  }

  public setProgress(progress: number | null): void {
    const next =
      progress === null || Number.isNaN(progress)
        ? null
        : Math.max(0, Math.min(100, Math.round(progress)));
    this.state.progress = next;
    if (next !== null && next >= 100 && !this.state.completed) {
      this.complete();
      return;
    }
    this.syncDom();
  }

  public setDrink(drink: DrinkType): void {
    this.state.drink = drink;
    this.syncDom();
  }

  public setMessage(message: string): void {
    this.state.message = message;
    this.syncDom();
  }

  public complete(message = 'Café prêt !'): void {
    this.state.progress = 100;
    this.state.completed = true;
    this.state.message = message;
    if (this.state.sound) {
      playReadyChime();
    }
    this.syncDom();
    this.options.onComplete?.();
  }

  public stop(): void {
    if (!this.state.isOpen) return;
    this.state.isOpen = false;
    this.stopLoops();
    this.unmountDom();
    this.options.onClose?.();
  }

  public destroy(): void {
    this.stopLoops();
    this.unmountDom();
    this.state.isOpen = false;
  }

  public getState(): LithaLoaderState {
    return { ...this.state };
  }

  private mountDom(): void {
    if (typeof document === 'undefined' || this.rootEl) return;

    const surface = this.options.theme?.surfaceColor ?? LITHA_BRAND_THEME.surfaceColor;
    const textCol = this.options.theme?.textColor ?? LITHA_BRAND_THEME.textColor;
    const accent = this.options.theme?.accentColor ?? LITHA_BRAND_THEME.accentColor;

    const root = document.createElement('div');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Chargement Litha Espresso');
    root.dataset.lithaLoader = 'true';
    Object.assign(root.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '9999',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(6, 14, 10, 0.94)',
      padding: '24px',
      fontFamily:
        "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      color: textCol,
    });

    const card = document.createElement('div');
    Object.assign(card.style, {
      background: surface,
      maxWidth: '420px',
      width: '100%',
      padding: '28px 24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
    });

    const title = document.createElement('h2');
    Object.assign(title.style, {
      margin: '0 0 14px',
      fontSize: '20px',
      fontWeight: '800',
      letterSpacing: '-0.02em',
      color: textCol,
    });

    const canvas = document.createElement('canvas');
    canvas.width = PIXEL_GRID_SIZE;
    canvas.height = PIXEL_GRID_SIZE;
    Object.assign(canvas.style, {
      width: '144px',
      height: '144px',
      imageRendering: 'pixelated',
      display: 'block',
      margin: '4px 0 12px',
    });

    const msg = document.createElement('div');
    msg.setAttribute('aria-live', 'polite');
    Object.assign(msg.style, {
      fontSize: '14px',
      fontWeight: '600',
      color: '#FFE066',
      minHeight: '22px',
      marginBottom: '12px',
    });

    const track = document.createElement('div');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    Object.assign(track.style, {
      width: '100%',
      height: '6px',
      background: '#0d2217',
      overflow: 'hidden',
      marginBottom: '8px',
    });

    const fill = document.createElement('div');
    Object.assign(fill.style, {
      height: '100%',
      width: '35%',
      background: accent,
    });
    track.appendChild(fill);

    const status = document.createElement('div');
    Object.assign(status.style, {
      fontSize: '12px',
      color: '#8CC5A4',
      marginBottom: '16px',
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Fermer';
    Object.assign(closeBtn.style, {
      background: accent,
      color: textCol,
      border: 'none',
      padding: '10px 18px',
      fontSize: '12px',
      fontWeight: '700',
      cursor: 'pointer',
    });
    closeBtn.addEventListener('click', () => this.stop());

    card.append(title, canvas, msg, track, status, closeBtn);
    root.appendChild(card);

    const mountTarget = this.options.target ?? document.body;
    mountTarget.appendChild(root);

    this.rootEl = root;
    this.titleEl = title;
    this.canvasEl = canvas;
    this.msgEl = msg;
    this.barFillEl = fill;
    this.statusEl = status;
    this.closeBtnEl = closeBtn;

    this.keyListener = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.options.dismissible !== false) {
        this.stop();
      }
    };
    window.addEventListener('keydown', this.keyListener);
  }

  private unmountDom(): void {
    if (this.keyListener) {
      window.removeEventListener('keydown', this.keyListener);
      this.keyListener = null;
    }
    this.rootEl?.remove();
    this.rootEl = null;
    this.titleEl = null;
    this.canvasEl = null;
    this.msgEl = null;
    this.barFillEl = null;
    this.statusEl = null;
    this.closeBtnEl = null;
  }

  private syncDom(): void {
    if (!this.rootEl) return;
    const preset = DRINK_PRESETS[this.state.drink];
    if (this.titleEl) {
      this.titleEl.textContent = `Litha Espresso · ${preset.label}`;
    }
    if (this.msgEl) {
      this.msgEl.textContent = this.state.message;
    }
    if (this.barFillEl) {
      this.barFillEl.style.width =
        this.state.progress === null ? '45%' : `${this.state.progress}%`;
    }
    if (this.statusEl) {
      this.statusEl.textContent =
        this.state.progress === null
          ? 'Extraction en cours...'
          : `${this.state.progress}%`;
    }
    if (this.closeBtnEl) {
      this.closeBtnEl.style.display =
        this.options.dismissible === false && !this.state.completed
          ? 'none'
          : 'inline-block';
    }
    this.drawCanvas();
  }

  private drawCanvas(): void {
    const ctx = this.canvasEl?.getContext?.('2d');
    if (!ctx) return;
    renderPixelMachineFrame(ctx, {
      frame: this.frame,
      mode: this.state.completed ? 'ready' : 'brewing',
      drink: this.state.drink,
      progress: this.state.progress,
      primaryColor: this.options.theme?.primaryColor,
      accentColor: this.options.theme?.accentColor,
      reducedMotion: shouldReduceMotion(this.options.reducedMotion),
    });
  }

  private startLoops(): void {
    this.stopLoops();
    if (typeof window === 'undefined') return;
    const reduced = shouldReduceMotion(this.options.reducedMotion);
    if (reduced) {
      this.drawCanvas();
      return;
    }

    let last = performance.now();
    const tick = (now: number) => {
      if (!this.state.isOpen) return;
      if (now - last >= 100) {
        last = now;
        this.frame = (this.frame + 1) % 24;
        this.drawCanvas();
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);

    if (!this.options.message) {
      let i = 0;
      this.msgTimerId = window.setInterval(() => {
        if (this.state.completed) return;
        i = (i + 1) % HUMOROUS_MESSAGES_FR.length;
        this.state.message = HUMOROUS_MESSAGES_FR[i];
        if (this.msgEl) this.msgEl.textContent = this.state.message;
      }, 1100);
    }
  }

  private stopLoops(): void {
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.msgTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.msgTimerId);
      this.msgTimerId = null;
    }
  }
}

export function createLithaLoader(
  defaultOptions?: LithaLoaderOptions
): LithaCoffeeLoader {
  return new LithaCoffeeLoader(defaultOptions);
}
