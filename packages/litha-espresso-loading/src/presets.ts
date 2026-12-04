import type { DrinkPreset, DrinkType } from './types';

export const LITHA_BRAND_THEME = {
  primaryColor: '#0B663A',
  accentColor: '#168A52',
  surfaceColor: '#070E0A',
  textColor: '#FBF7EE',
  cremaColor: '#C68642',
} as const;

export const DRINK_PRESETS: Record<DrinkType, DrinkPreset> = {
  espresso: {
    id: 'espresso',
    label: 'Espresso',
    brewMs: 2800,
    maxFill: 0.58,
    hasMilkFoam: false,
    cremaHeight: 2,
    liquidColor: '#2B150A',
    cremaColor: '#C68642',
  },
  lungo: {
    id: 'lungo',
    label: 'Café Long',
    brewMs: 3600,
    maxFill: 0.86,
    hasMilkFoam: false,
    cremaHeight: 2,
    liquidColor: '#4E2A17',
    cremaColor: '#D49A56',
  },
  cappuccino: {
    id: 'cappuccino',
    label: 'Cappuccino',
    brewMs: 4000,
    maxFill: 0.92,
    hasMilkFoam: true,
    cremaHeight: 3,
    liquidColor: '#6D3E24',
    cremaColor: '#F5ECD7',
  },
};

export const HUMOROUS_MESSAGES_FR: string[] = [
  'Capsulating...',
  'Cafettating...',
  'Percolating...',
  'Torréfiating...',
  'Crema-compiling...',
  'Pressurizing 9 bars...',
  'Bean-grinding...',
  'Décafé-refusing...',
  'Moussifying...',
  'Arabica-caching...',
  'Voilier-cargo arriving...',
  'Granulés-roasting...',
  'Caféine-injecting...',
  'Barista-debugging...',
];
