import { LithaCoffeeLoader } from './LithaCoffeeLoader';
import type { DrinkType, ReducedMotionMode } from './types';

const BaseHTMLElement =
  typeof HTMLElement !== 'undefined'
    ? HTMLElement
    : (class {} as unknown as typeof HTMLElement);

export class LithaCoffeeLoaderElement extends BaseHTMLElement {
  private controller: LithaCoffeeLoader | null = null;

  public static get observedAttributes(): string[] {
    return [
      'open',
      'drink',
      'progress',
      'message',
      'sound',
      'primary-color',
      'reduced-motion',
      'dismissible',
    ];
  }

  public connectedCallback(): void {
    if (!this.controller) {
      this.controller = new LithaCoffeeLoader({
        onComplete: () => {
          this.dispatchEvent(new CustomEvent('litha-complete', { bubbles: true }));
        },
        onClose: () => {
          this.removeAttribute('open');
          this.dispatchEvent(new CustomEvent('litha-close', { bubbles: true }));
        },
      });
    }
    this.syncAttributes();
  }

  public disconnectedCallback(): void {
    this.controller?.destroy();
    this.controller = null;
  }

  public attributeChangedCallback(): void {
    this.syncAttributes();
  }

  private syncAttributes(): void {
    if (!this.controller) return;
    const isOpen = this.hasAttribute('open') && this.getAttribute('open') !== 'false';
    const drink = (this.getAttribute('drink') as DrinkType | null) ?? 'espresso';
    const progressAttr = this.getAttribute('progress');
    const message = this.getAttribute('message') ?? undefined;
    const sound = this.getAttribute('sound') === 'true';
    const primaryColor = this.getAttribute('primary-color') ?? undefined;
    const reducedMotion =
      (this.getAttribute('reduced-motion') as ReducedMotionMode | null) ?? 'auto';
    const dismissible = this.getAttribute('dismissible') !== 'false';

    if (isOpen) {
      const progress =
        progressAttr !== null && progressAttr !== '' ? Number(progressAttr) : null;
      const state = this.controller.getState();
      if (!state.isOpen) {
        this.controller.start({
          drink,
          progress,
          message,
          sound,
          reducedMotion,
          dismissible,
          theme: primaryColor ? { primaryColor } : undefined,
        });
      } else {
        this.controller.setDrink(drink);
        this.controller.setProgress(progress);
        if (message !== undefined) this.controller.setMessage(message);
      }
    } else if (this.controller.getState().isOpen) {
      this.controller.stop();
    }
  }
}

export function registerLithaCoffeeElement(tagName = 'litha-coffee-loader'): void {
  if (typeof customElements === 'undefined') return;
  if (!customElements.get(tagName)) {
    customElements.define(tagName, LithaCoffeeLoaderElement);
  }
}
