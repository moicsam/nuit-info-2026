export type DrinkType = 'espresso' | 'lungo' | 'cappuccino';
export type ReducedMotionMode = 'auto' | 'always' | 'never';

export interface DrinkPreset {
  id: DrinkType;
  label: string;
  brewMs: number;
  maxFill: number;
  hasMilkFoam: boolean;
  cremaHeight: number;
  liquidColor: string;
  cremaColor: string;
}

export interface LithaTheme {
  primaryColor?: string;
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
}

export interface LithaLoaderOptions {
  drink?: DrinkType;
  progress?: number | null;
  message?: string;
  sound?: boolean;
  reducedMotion?: ReducedMotionMode;
  dismissible?: boolean;
  theme?: LithaTheme;
  target?: HTMLElement;
  onComplete?: () => void;
  onClose?: () => void;
}

export interface LithaLoaderState {
  isOpen: boolean;
  drink: DrinkType;
  progress: number | null;
  message: string;
  completed: boolean;
  sound: boolean;
}

export interface LithaLoaderController {
  start: (options?: LithaLoaderOptions) => void;
  setProgress: (progress: number | null) => void;
  setDrink: (drink: DrinkType) => void;
  setMessage: (message: string) => void;
  complete: (message?: string) => void;
  stop: () => void;
  destroy: () => void;
  getState: () => LithaLoaderState;
}
