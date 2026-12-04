import { registerLithaCoffeeElement } from './element';

export { createLithaLoader, LithaCoffeeLoader } from './LithaCoffeeLoader';
export { LithaCoffeeLoaderElement, registerLithaCoffeeElement } from './element';
export { PIXEL_GRID_SIZE, renderPixelMachineFrame } from './pixelMachine';
export { DRINK_PRESETS, HUMOROUS_MESSAGES_FR, LITHA_BRAND_THEME } from './presets';
export type {
  DrinkPreset,
  DrinkType,
  LithaLoaderController,
  LithaLoaderOptions,
  LithaLoaderState,
  LithaTheme,
  ReducedMotionMode,
} from './types';

if (typeof window !== 'undefined') {
  registerLithaCoffeeElement();
}
