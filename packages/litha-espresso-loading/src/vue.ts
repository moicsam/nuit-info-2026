import { onUnmounted } from 'vue';
import { createLithaLoader, type LithaCoffeeLoader } from './LithaCoffeeLoader';
import type { LithaLoaderOptions } from './types';

export function useLithaLoader(defaultOptions?: LithaLoaderOptions): LithaCoffeeLoader {
  const loader = createLithaLoader(defaultOptions);
  onUnmounted(() => {
    loader.destroy();
  });
  return loader;
}

export * from './types';
export { DRINK_PRESETS, HUMOROUS_MESSAGES_FR, LITHA_BRAND_THEME } from './presets';
