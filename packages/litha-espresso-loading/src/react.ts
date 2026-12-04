import { useEffect, useMemo, useRef } from 'react';
import { createLithaLoader, type LithaCoffeeLoader } from './LithaCoffeeLoader';
import type { LithaLoaderOptions } from './types';

export function useLithaLoader(defaultOptions?: LithaLoaderOptions): LithaCoffeeLoader {
  const loaderRef = useRef<LithaCoffeeLoader | null>(null);
  if (!loaderRef.current) {
    loaderRef.current = createLithaLoader(defaultOptions);
  }

  useEffect(() => {
    return () => {
      loaderRef.current?.destroy();
      loaderRef.current = null;
    };
  }, []);

  return useMemo(() => loaderRef.current!, []);
}

export interface LithaCoffeeModalProps extends LithaLoaderOptions {
  open: boolean;
}

export function LithaCoffeeModal(props: LithaCoffeeModalProps): null {
  const { open, ...options } = props;
  const loader = useLithaLoader(options);

  useEffect(() => {
    if (open) {
      loader.start(options);
    } else if (loader.getState().isOpen) {
      loader.stop();
    }
  }, [
    open,
    options.drink,
    options.progress,
    options.message,
    options.sound,
    options.reducedMotion,
    options.theme?.primaryColor,
    loader,
  ]);

  return null;
}

export * from './types';
export { DRINK_PRESETS, HUMOROUS_MESSAGES_FR, LITHA_BRAND_THEME } from './presets';
