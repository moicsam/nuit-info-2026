// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DRINK_PRESETS,
  HUMOROUS_MESSAGES_FR,
  createLithaLoader,
  registerLithaCoffeeElement,
} from '../src/index';

describe('litha-espresso-loading', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          imageSmoothingEnabled: false,
          fillStyle: '#000',
          clearRect: vi.fn(),
          fillRect: vi.fn(),
        }) as unknown as CanvasRenderingContext2D
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('opens modal, updates determinate progress 0 -> 100, and calls onComplete', () => {
    const onComplete = vi.fn();
    const loader = createLithaLoader({ drink: 'espresso', onComplete });

    loader.start({ progress: 0 });
    expect(loader.getState().isOpen).toBe(true);
    expect(document.querySelector('[data-litha-loader="true"]')).not.toBeNull();

    loader.setProgress(50);
    expect(loader.getState().progress).toBe(50);

    loader.setProgress(100);
    expect(loader.getState().completed).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);

    loader.stop();
    expect(loader.getState().isOpen).toBe(false);
    expect(document.querySelector('[data-litha-loader="true"]')).toBeNull();
  });

  it('supports indeterminate progress and drink switching', () => {
    const loader = createLithaLoader({ drink: 'cappuccino', progress: null });
    loader.start();
    expect(loader.getState().progress).toBeNull();
    expect(loader.getState().drink).toBe('cappuccino');

    loader.setDrink('lungo');
    expect(loader.getState().drink).toBe('lungo');
    expect(DRINK_PRESETS.lungo.label).toBe('Café Long');
    loader.destroy();
  });

  it('includes playful coffee messages and supports Escape close', () => {
    expect(HUMOROUS_MESSAGES_FR).toContain('Capsulating...');
    expect(HUMOROUS_MESSAGES_FR).toContain('Cafettating...');

    const onClose = vi.fn();
    const loader = createLithaLoader({ dismissible: true, onClose });
    loader.start();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(loader.getState().isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('registers <litha-coffee-loader> custom element and opens via attributes', () => {
    registerLithaCoffeeElement('litha-coffee-loader');
    const el = document.createElement('litha-coffee-loader');
    el.setAttribute('open', '');
    el.setAttribute('drink', 'espresso');
    el.setAttribute('progress', '35');
    document.body.appendChild(el);

    expect(document.querySelector('[data-litha-loader="true"]')).not.toBeNull();
    el.remove();
    expect(document.querySelector('[data-litha-loader="true"]')).toBeNull();
  });
});
