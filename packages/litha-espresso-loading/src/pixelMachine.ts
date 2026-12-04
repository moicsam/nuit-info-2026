import { DRINK_PRESETS, LITHA_BRAND_THEME } from './presets';
import type { DrinkType } from './types';

export const PIXEL_GRID_SIZE = 48;

type PixelBuffer = (string | null)[];

function createBuffer(): PixelBuffer {
  return new Array<string | null>(PIXEL_GRID_SIZE * PIXEL_GRID_SIZE).fill(null);
}

function setPx(buf: PixelBuffer, x: number, y: number, color: string): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= PIXEL_GRID_SIZE || iy < 0 || iy >= PIXEL_GRID_SIZE) return;
  buf[iy * PIXEL_GRID_SIZE + ix] = color;
}

function getPx(buf: PixelBuffer, x: number, y: number): string | null {
  if (x < 0 || x >= PIXEL_GRID_SIZE || y < 0 || y >= PIXEL_GRID_SIZE) return null;
  return buf[y * PIXEL_GRID_SIZE + x];
}

function fillRectPx(
  buf: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      setPx(buf, x0 + dx, y0 + dy, color);
    }
  }
}

function applyOutline(charBuf: PixelBuffer, outBuf: PixelBuffer): void {
  for (let y = 0; y < PIXEL_GRID_SIZE; y++) {
    for (let x = 0; x < PIXEL_GRID_SIZE; x++) {
      const idx = y * PIXEL_GRID_SIZE + x;
      const c = charBuf[idx];
      if (c) {
        outBuf[idx] = c;
      } else {
        const hasNeighbor =
          getPx(charBuf, x, y - 1) ||
          getPx(charBuf, x, y + 1) ||
          getPx(charBuf, x - 1, y) ||
          getPx(charBuf, x + 1, y);
        if (hasNeighbor) {
          outBuf[idx] = '#05070B';
        }
      }
    }
  }
}

function drawSteam(
  buf: PixelBuffer,
  baseX: number,
  baseY: number,
  height: number,
  phase: number,
  hi: string,
  dim: string
): void {
  for (let i = 0; i < height; i++) {
    const sway = Math.round(Math.sin((i + phase) * 0.9) * 1.1);
    const y = baseY - i;
    const x = baseX + sway;
    setPx(buf, x, y, i < height - 2 ? hi : dim);
  }
}

export interface PixelMachineRenderOptions {
  frame: number;
  mode: 'ambient' | 'brewing' | 'ready';
  drink: DrinkType;
  progress: number | null;
  primaryColor?: string;
  accentColor?: string;
  reducedMotion?: boolean;
}

export function renderPixelMachineFrame(
  ctx: CanvasRenderingContext2D,
  {
    frame,
    mode,
    drink,
    progress,
    primaryColor = LITHA_BRAND_THEME.primaryColor,
    accentColor = LITHA_BRAND_THEME.accentColor,
    reducedMotion = false,
  }: PixelMachineRenderOptions
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, PIXEL_GRID_SIZE, PIXEL_GRID_SIZE);

  const preset = DRINK_PRESETS[drink];
  const f = reducedMotion ? 0 : frame;
  const ox = reducedMotion || mode === 'ready' ? 0 : f % 2 === 0 ? 0 : 1;
  const oy = reducedMotion || mode !== 'brewing' ? 0 : f % 4 === 1 ? -1 : 0;

  const machBuf = createBuffer();
  const outBuf = createBuffer();
  const fxBuf = createBuffer();

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(8 + ox, 44, 32, 2);

  // Steel warmer rail & fascia
  fillRectPx(machBuf, 11 + ox, 11 + oy, 26, 2, '#C8D3DE');
  fillRectPx(machBuf, 10 + ox, 13 + oy, 28, 9, primaryColor);
  fillRectPx(machBuf, 10 + ox, 13 + oy, 28, 2, accentColor);
  fillRectPx(machBuf, 14 + ox, 15 + oy, 11, 4, '#064024');
  fillRectPx(machBuf, 15 + ox, 16 + oy, 9, 2, '#FBF7EE');

  // Status LED
  const ledCol = mode === 'brewing' ? '#FFB000' : '#38FF7A';
  fillRectPx(machBuf, 34 + ox, 16 + oy, 2, 2, ledCol);

  // Body & bay
  fillRectPx(machBuf, 10 + ox, 22 + oy, 7, 18, primaryColor);
  fillRectPx(machBuf, 17 + ox, 22 + oy, 18, 18, '#434E5B');
  fillRectPx(machBuf, 19 + ox, 23 + oy, 14, 16, '#151B22');

  // Grouphead & portafilter
  fillRectPx(machBuf, 21 + ox, 22 + oy, 10, 3, '#7D8B99');
  fillRectPx(machBuf, 23 + ox, 25 + oy, 6, 2, '#222830');
  setPx(machBuf, 24 + ox, 27 + oy, '#7D8B99');
  setPx(machBuf, 27 + ox, 27 + oy, '#7D8B99');
  fillRectPx(machBuf, 30 + ox, 23 + oy, 11, 2, '#1A1F26');
  fillRectPx(machBuf, 39 + ox, 23 + oy, 3, 2, LITHA_BRAND_THEME.cremaColor);

  // Drip tray
  fillRectPx(machBuf, 9 + ox, 40 + oy, 30, 3, '#7D8B99');
  fillRectPx(machBuf, 9 + ox, 40 + oy, 30, 1, '#C8D3DE');

  // Glass cup & progressive liquid
  const cupLeft = 20;
  const cupRight = 31;
  const cupTop = 32;
  const cupBottom = 39;

  let pct = 0.5;
  if (mode === 'ready') pct = 1;
  else if (mode === 'brewing') {
    pct =
      progress === null
        ? 0.25 + 0.65 * (0.5 + 0.5 * Math.sin((f % 16) * (Math.PI / 8)))
        : Math.max(0, Math.min(100, progress)) / 100;
  }

  const fillPx = Math.round((cupBottom - cupTop) * preset.maxFill * pct);
  const liquidTop = cupBottom - fillPx;

  if (fillPx > 0) {
    for (let y = liquidTop; y < cupBottom; y++) {
      const topDist = y - liquidTop;
      const col =
        preset.hasMilkFoam && topDist === 0
          ? '#FFFFFF'
          : topDist < preset.cremaHeight
            ? preset.cremaColor
            : preset.liquidColor;
      fillRectPx(machBuf, cupLeft + 1, y, cupRight - cupLeft - 1, 1, col);
    }
  }

  fillRectPx(machBuf, cupLeft, cupTop, 1, cupBottom - cupTop + 1, '#C8D3DE');
  fillRectPx(machBuf, cupRight, cupTop, 1, cupBottom - cupTop + 1, '#C8D3DE');
  fillRectPx(machBuf, cupLeft, cupBottom, cupRight - cupLeft + 1, 1, '#7D8B99');
  fillRectPx(machBuf, cupRight + 1, cupTop + 2, 2, 1, '#C8D3DE');
  fillRectPx(machBuf, cupRight + 1, cupTop + 4, 2, 1, '#C8D3DE');

  applyOutline(machBuf, outBuf);

  if (mode === 'brewing') {
    const bottom = Math.max(28 + oy, Math.min(cupBottom - 1, liquidTop));
    for (let y = 28 + oy; y <= bottom; y++) {
      const alt = (y + f) % 2 === 0;
      setPx(fxBuf, 24 + ox, y, alt ? LITHA_BRAND_THEME.cremaColor : '#3B1F11');
      setPx(fxBuf, 27 + ox, y, alt ? '#3B1F11' : LITHA_BRAND_THEME.cremaColor);
    }
  }

  drawSteam(fxBuf, 18, 9, mode === 'brewing' ? 7 : 5, f, '#DCE7EF', '#7D8B99');
  drawSteam(fxBuf, 29, 9, mode === 'brewing' ? 6 : 4, f + 2, '#DCE7EF', '#7D8B99');
  if (pct > 0.2) {
    drawSteam(fxBuf, 25, 30, 4, f + 1, '#FBF7EE', '#7D8B99');
  }

  for (let y = 0; y < PIXEL_GRID_SIZE; y++) {
    for (let x = 0; x < PIXEL_GRID_SIZE; x++) {
      const idx = y * PIXEL_GRID_SIZE + x;
      const col = fxBuf[idx] ?? outBuf[idx];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
