export type DrinkType = 'espresso' | 'lungo' | 'cappuccino';
export type EspressoRenderMode = 'ambient' | 'brewing' | 'ready' | 'crazy';

export const ESPRESSO_GRID_SIZE = 48;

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

export const LITHA_BRAND_THEME = {
  primary: '#0B663A',
  primaryHi: '#168A52',
  primaryShade: '#064024',
  surface: '#070E0A',
  cream: '#FBF7EE',
  crema: '#C68642',
  roast: '#3B1F11',
  roastDark: '#241209',
  steelHi: '#C8D3DE',
  steelMid: '#7D8B99',
  steelDark: '#434E5B',
} as const;

export const DRINK_PRESETS: Record<DrinkType, DrinkPreset> = {
  espresso: {
    id: 'espresso',
    label: 'ESPRESSO',
    brewMs: 2800,
    maxFill: 0.58,
    hasMilkFoam: false,
    cremaHeight: 2,
    liquidColor: '#2B150A',
    cremaColor: '#C68642',
  },
  lungo: {
    id: 'lungo',
    label: 'CAFÉ LONG',
    brewMs: 3600,
    maxFill: 0.86,
    hasMilkFoam: false,
    cremaHeight: 2,
    liquidColor: '#4E2A17',
    cremaColor: '#D49A56',
  },
  cappuccino: {
    id: 'cappuccino',
    label: 'CAPPUCCINO',
    brewMs: 4000,
    maxFill: 0.92,
    hasMilkFoam: true,
    cremaHeight: 3,
    liquidColor: '#6D3E24',
    cremaColor: '#F5ECD7',
  },
};

export const FUNNY_COFFEE_WORDS: string[] = [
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
  'Espresso-boosting...',
];

export const FATIGUED_COFFEE_WORDS: string[] = [
  'FATIGUÉ ? UN CAFÉ = 1 INDICE !',
  'CAFETTATING EN PANIQUE ! (+ INDICE)',
  'TUX S’ENDORT... BOIS UN ESPRESSO !',
  'SURCHAUFFE 9 BARS ! CLIQUE-MOI !',
  'CAPSULATING URGENT ! BESOIN D’AIDE ?',
];

type PixelBuffer = (string | null)[];

function createBuffer(): PixelBuffer {
  return new Array<string | null>(ESPRESSO_GRID_SIZE * ESPRESSO_GRID_SIZE).fill(null);
}

function setPx(buf: PixelBuffer, x: number, y: number, color: string): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= ESPRESSO_GRID_SIZE || iy < 0 || iy >= ESPRESSO_GRID_SIZE) return;
  buf[iy * ESPRESSO_GRID_SIZE + ix] = color;
}

function getPx(buf: PixelBuffer, x: number, y: number): string | null {
  if (x < 0 || x >= ESPRESSO_GRID_SIZE || y < 0 || y >= ESPRESSO_GRID_SIZE) return null;
  return buf[y * ESPRESSO_GRID_SIZE + x];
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
  for (let y = 0; y < ESPRESSO_GRID_SIZE; y++) {
    for (let x = 0; x < ESPRESSO_GRID_SIZE; x++) {
      const idx = y * ESPRESSO_GRID_SIZE + x;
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

function drawSteamWisp(
  buf: PixelBuffer,
  baseX: number,
  baseY: number,
  height: number,
  phase: number,
  colorHi: string,
  colorDim: string
): void {
  for (let i = 0; i < height; i++) {
    const sway = Math.round(Math.sin((i + phase) * 0.9) * 1.1);
    const y = baseY - i;
    const x = baseX + sway;
    const col = i < height - 2 ? colorHi : colorDim;
    setPx(buf, x, y, col);
    if (i % 3 === 1 && i < height - 1) {
      setPx(buf, x + 1, y, colorDim);
    }
  }
}

function drawSparkle(buf: PixelBuffer, cx: number, cy: number, phase: number, color: string): void {
  if (phase % 2 === 0) {
    setPx(buf, cx, cy, '#FFFFFF');
    setPx(buf, cx - 1, cy, color);
    setPx(buf, cx + 1, cy, color);
    setPx(buf, cx, cy - 1, color);
    setPx(buf, cx, cy + 1, color);
  } else {
    setPx(buf, cx, cy, color);
    setPx(buf, cx - 1, cy - 1, color);
    setPx(buf, cx + 1, cy + 1, color);
  }
}

export interface RenderEspressoOptions {
  frame: number;
  mode: EspressoRenderMode;
  drink: DrinkType;
  progress: number | null;
  primaryColor?: string;
  reducedMotion?: boolean;
}

export function renderEspressoFrame(
  ctx: CanvasRenderingContext2D,
  {
    frame,
    mode,
    drink,
    progress,
    primaryColor = LITHA_BRAND_THEME.primary,
    reducedMotion = false,
  }: RenderEspressoOptions
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ESPRESSO_GRID_SIZE, ESPRESSO_GRID_SIZE);

  const preset = DRINK_PRESETS[drink];
  const f = reducedMotion ? (mode === 'crazy' ? 2 : 0) : frame;
  const isCustomPrimary = primaryColor.toUpperCase() !== LITHA_BRAND_THEME.primary;
  const bodyPrimary = primaryColor;
  const bodyHi = isCustomPrimary ? primaryColor : LITHA_BRAND_THEME.primaryHi;
  const bodyShade = isCustomPrimary ? '#042E19' : LITHA_BRAND_THEME.primaryShade;

  // Tom & Jerry doghouse rubber-hose squash/stretch kinematics for 'crazy' mode
  const crazyScaleW = [4, -3, 2, -2, 5, -2, 3, 0];
  const crazyScaleH = [-3, 4, -1, 3, -4, 3, -2, 1];
  const crazyHopY = [0, 4, 6, 3, 0, 5, 4, 1];
  const crazyTiltX = [-2, 2, -3, 3, -1, 2, -2, 1];
  const crazyLidLift = [1, 3, 4, 3, 0, 3, 2, 1];

  const isCrazy = mode === 'crazy';
  const cf = f % 8;

  const scaleW = isCrazy ? crazyScaleW[cf] : 0;
  const scaleH = isCrazy ? crazyScaleH[cf] : 0;
  const hopY = isCrazy && !reducedMotion ? crazyHopY[cf] : isCrazy ? 2 : 0;
  const lidLift = isCrazy ? crazyLidLift[cf] : 0;

  // Subtle 1px mechanical vibration while running or brewing
  const vibX = isCrazy
    ? reducedMotion
      ? 0
      : crazyTiltX[cf]
    : reducedMotion || mode === 'ready'
      ? 0
      : mode === 'brewing'
        ? f % 2 === 0
          ? 0
          : 1
        : f % 4 === 2
          ? 1
          : 0;
  const vibY = isCrazy ? -hopY : reducedMotion || mode !== 'brewing' ? 0 : f % 4 === 1 ? -1 : 0;

  const ox = vibX;
  const oy = vibY;

  const bx = Math.max(5, Math.min(16, 10 + ox - Math.floor(scaleW / 2)));
  const bw = Math.max(22, Math.min(35, 28 + scaleW));
  const bayHeight = Math.max(13, 18 + Math.round(scaleH * 0.7));
  const headHeight = Math.max(7, 9 + Math.round(scaleH * 0.3));
  const bottomY = 40 + oy;
  const bayTopY = bottomY - bayHeight;
  const headTopY = bayTopY - headHeight;

  const machBuf = createBuffer();
  const outBuf = createBuffer();
  const fxBuf = createBuffer();

  // 1. Ground contact shadow (shrinks inversely with hop height)
  const groundY = 44;
  const shadowShrink = Math.min(7, hopY);
  const shadowW = Math.max(16, 32 - shadowShrink * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(Math.round(24 - shadowW / 2) + (isCrazy ? 0 : ox), groundY, shadowW, 2);
  ctx.fillRect(Math.round(24 - (shadowW - 4) / 2) + (isCrazy ? 0 : ox), groundY + 2, shadowW - 4, 1);

  // 2. Top cup-warmer rail & lid (pops open on 'crazy' peaks!)
  const lidY = headTopY - 2 - lidLift;
  fillRectPx(machBuf, bx + 1, lidY, Math.max(16, bw - 2), 2, LITHA_BRAND_THEME.steelHi);
  fillRectPx(machBuf, bx + 2, lidY + 1, Math.max(14, bw - 4), 1, LITHA_BRAND_THEME.steelMid);

  // 3. Upper Litha Espresso head fascia
  fillRectPx(machBuf, bx, headTopY, bw, headHeight, bodyPrimary);
  fillRectPx(machBuf, bx, headTopY, bw, 2, bodyHi);
  fillRectPx(machBuf, bx, bayTopY - 2, bw, 2, bodyShade);
  fillRectPx(machBuf, bx + bw - 4, headTopY + 2, 4, Math.max(3, headHeight - 4), bodyShade);

  // Clean "LITHA" crisp pixel wordmark plate on fascia
  fillRectPx(machBuf, bx + 4, headTopY + 2, 11, 4, bodyShade);
  fillRectPx(machBuf, bx + 5, headTopY + 3, 2, 2, LITHA_BRAND_THEME.cream);
  fillRectPx(machBuf, bx + 8, headTopY + 3, 1, 2, LITHA_BRAND_THEME.cream);
  fillRectPx(machBuf, bx + 10, headTopY + 3, 2, 2, LITHA_BRAND_THEME.cream);
  fillRectPx(machBuf, bx + 13, headTopY + 3, 1, 2, LITHA_BRAND_THEME.cream);

  // Pressure gauge + blinking status LED (flashes red/amber in 'crazy' mode)
  const gaugeX = bx + bw - 10;
  fillRectPx(machBuf, gaugeX, headTopY + 2, 4, 4, LITHA_BRAND_THEME.steelHi);
  fillRectPx(machBuf, gaugeX + 1, headTopY + 3, 2, 2, '#0A1510');
  setPx(machBuf, gaugeX + 1 + (f % 2), headTopY + 3, isCrazy ? '#FF3B5C' : '#FFB000');

  const ledOn = mode === 'ready' || f % (isCrazy ? 2 : 6) < (isCrazy ? 1 : 4);
  const ledColor = isCrazy
    ? f % 2 === 0
      ? '#FF3B5C'
      : '#FFB000'
    : mode === 'brewing'
      ? ledOn
        ? '#FFB000'
        : '#6B4800'
      : ledOn
        ? '#38FF7A'
        : '#14582C';
  fillRectPx(machBuf, bx + bw - 4, headTopY + 3, 2, 2, ledColor);

  // 4. Vertical backplate + left machine column
  const colW = Math.max(5, Math.round(bw * 0.25));
  fillRectPx(machBuf, bx, bayTopY, colW, bayHeight, bodyPrimary);
  fillRectPx(machBuf, bx, bayTopY, 2, bayHeight, bodyHi);
  fillRectPx(machBuf, bx + colW, bayTopY, bw - colW - 2, bayHeight, LITHA_BRAND_THEME.steelDark);
  fillRectPx(machBuf, bx + colW + 2, bayTopY + 1, Math.max(10, bw - colW - 6), Math.max(10, bayHeight - 2), '#151B22');

  // 5. Grouphead + Portafilter & Handle
  const bayCenter = Math.round(bx + colW + (bw - colW) / 2) - 1;
  fillRectPx(machBuf, bayCenter - 5, bayTopY, 10, 3, LITHA_BRAND_THEME.steelMid);
  fillRectPx(machBuf, bayCenter - 4, bayTopY, 8, 1, LITHA_BRAND_THEME.steelHi);
  fillRectPx(machBuf, bayCenter - 3, bayTopY + 3, 6, 2, '#222830');
  // Dual espresso spouts
  setPx(machBuf, bayCenter - 2, bayTopY + 5, LITHA_BRAND_THEME.steelMid);
  setPx(machBuf, bayCenter + 1, bayTopY + 5, LITHA_BRAND_THEME.steelMid);
  // Portafilter arm & brass tip extending right
  const handleStart = bayCenter + 4;
  fillRectPx(machBuf, handleStart, bayTopY + 1, Math.max(6, bx + bw + 3 - handleStart), 2, '#1A1F26');
  fillRectPx(machBuf, Math.min(43, bx + bw + 1), bayTopY + 1, 3, 2, LITHA_BRAND_THEME.crema);
  setPx(machBuf, Math.min(45, bx + bw + 3), bayTopY + 1, '#FFE066');

  // 6. Steaming wand on left side of bay
  fillRectPx(machBuf, bx + colW - 3, bayTopY + 1, 2, 7, LITHA_BRAND_THEME.steelHi);
  setPx(machBuf, bx + colW - 2, bayTopY + 8, LITHA_BRAND_THEME.steelMid);

  // 7. Heavy brushed steel drip tray base
  fillRectPx(machBuf, bx - 1, bottomY, bw + 2, 3, LITHA_BRAND_THEME.steelMid);
  fillRectPx(machBuf, bx - 1, bottomY, bw + 2, 1, LITHA_BRAND_THEME.steelHi);
  fillRectPx(machBuf, bx - 1, bottomY + 2, bw + 2, 1, LITHA_BRAND_THEME.steelDark);
  for (let gx = bx + colW + 2; gx <= bx + bw - 3; gx += 2) {
    setPx(machBuf, gx, bottomY, '#10151B');
  }

  // 8. Clear pixel glass cup inside the bay
  const cupLeft = bayCenter - 5;
  const cupRight = bayCenter + 6;
  const cupBottom = bottomY - 1;
  const cupTop = cupBottom - 7;

  // Compute fill ratio 0..1
  let effectiveProgress = 0.48;
  if (mode === 'ready') {
    effectiveProgress = 1;
  } else if (mode === 'brewing') {
    if (progress === null) {
      effectiveProgress = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin((f % 16) * (Math.PI / 8)));
    } else {
      effectiveProgress = Math.max(0, Math.min(100, progress)) / 100;
    }
  } else if (isCrazy) {
    effectiveProgress = 0.6 + (cf % 2 === 0 ? 0.2 : 0);
  } else {
    // 'ambient': steady warm half-filled cup cycling gently
    effectiveProgress = 0.45 + (f % 12 < 6 ? 0.05 : 0);
  }

  const innerHeight = cupBottom - cupTop; // 7px usable interior
  const fillPx = Math.round(innerHeight * preset.maxFill * effectiveProgress);
  const liquidTop = cupBottom - fillPx;

  // Cup liquid contents
  if (fillPx > 0) {
    for (let y = liquidTop; y < cupBottom; y++) {
      const distFromTop = y - liquidTop;
      let col = preset.liquidColor;
      if (preset.hasMilkFoam) {
        if (distFromTop === 0) {
          col = '#FFFFFF';
        } else if (distFromTop < preset.cremaHeight) {
          col = preset.cremaColor;
        }
      } else if (distFromTop < preset.cremaHeight) {
        col = preset.cremaColor;
      }
      fillRectPx(machBuf, cupLeft + 1, y, cupRight - cupLeft - 1, 1, col);
    }
  }

  // Glass outline & handle
  fillRectPx(machBuf, cupLeft, cupTop, 1, cupBottom - cupTop + 1, LITHA_BRAND_THEME.steelHi);
  fillRectPx(machBuf, cupRight, cupTop, 1, cupBottom - cupTop + 1, LITHA_BRAND_THEME.steelHi);
  fillRectPx(machBuf, cupLeft, cupBottom, cupRight - cupLeft + 1, 1, LITHA_BRAND_THEME.steelMid);
  // Glass specular highlight
  fillRectPx(machBuf, cupLeft + 2, cupTop + 1, 1, 4, '#E8F2FA');
  // Cup handle on right
  fillRectPx(machBuf, cupRight + 1, cupTop + 2, 2, 1, LITHA_BRAND_THEME.steelHi);
  setPx(machBuf, cupRight + 2, cupTop + 3, LITHA_BRAND_THEME.steelMid);
  fillRectPx(machBuf, cupRight + 1, cupTop + 4, 2, 1, LITHA_BRAND_THEME.steelHi);

  // 9. Outline the core machine + glass
  applyOutline(machBuf, outBuf);

  // 10. Animated pouring stream, droplets, vapor wisps & Tom & Jerry explosions in fxBuf
  if (mode === 'brewing') {
    const streamTop = bayTopY + 6;
    const streamBottom = Math.max(streamTop, Math.min(cupBottom - 1, liquidTop));
    for (let y = streamTop; y <= streamBottom; y++) {
      const shimmer = (y + f) % 2 === 0;
      setPx(fxBuf, bayCenter - 2, y, shimmer ? LITHA_BRAND_THEME.crema : LITHA_BRAND_THEME.roast);
      setPx(fxBuf, bayCenter + 1, y, shimmer ? LITHA_BRAND_THEME.roast : LITHA_BRAND_THEME.crema);
    }
    if (!reducedMotion && fillPx > 0) {
      setPx(fxBuf, bayCenter - 3 + (f % 2), liquidTop - 1, LITHA_BRAND_THEME.crema);
      setPx(fxBuf, bayCenter + 2 - (f % 2), liquidTop - 1, '#FFFFFF');
    }
  } else if (mode === 'ambient') {
    const dropPhase = f % 10;
    if (dropPhase >= 3 && dropPhase <= 6) {
      const dy = bayTopY + 6 + (dropPhase - 3);
      setPx(fxBuf, bayCenter - 1, dy, LITHA_BRAND_THEME.crema);
    }
  } else if (mode === 'ready') {
    drawSparkle(fxBuf, Math.max(2, cupLeft - 4), cupTop - 4, f, '#FFE066');
    drawSparkle(fxBuf, Math.min(45, cupRight + 4), cupTop - 2, f + 1, '#38FF7A');
  } else if (isCrazy) {
    // Cartoon vapor blasts shooting out under the popped lid + sides
    const puffOff = cf % 3;
    fillRectPx(fxBuf, bx + 4, Math.max(2, lidY - 4 - puffOff), 4, 3, '#FFFFFF');
    fillRectPx(fxBuf, bx + 5, Math.max(1, lidY - 5 - puffOff), 2, 2, '#DCE7EF');
    fillRectPx(fxBuf, bx + bw - 9, Math.max(2, lidY - 3 - ((cf + 1) % 3)), 4, 3, '#FFFFFF');
    fillRectPx(fxBuf, bx + bw - 8, Math.max(1, lidY - 4 - ((cf + 1) % 3)), 2, 2, '#7D8B99');

    // Side steam jets from left & right pressure seams
    fillRectPx(fxBuf, Math.max(1, bx - 5 - (cf % 2)), bayTopY + 1, 3, 2, '#DCE7EF');
    setPx(fxBuf, Math.max(1, bx - 6 - (cf % 2)), bayTopY, '#7D8B99');
    fillRectPx(fxBuf, Math.min(44, bx + bw + 2 + (cf % 2)), headTopY + 2, 3, 2, '#FFFFFF');
    setPx(fxBuf, Math.min(46, bx + bw + 5 + (cf % 2)), headTopY + 1, '#7D8B99');

    // Cartoon action lines & flashing amber '!' pressure alert above left corner
    if (!reducedMotion) {
      setPx(fxBuf, Math.max(1, bx - 3), headTopY - 1, '#FFB000');
      setPx(fxBuf, Math.max(1, bx - 4), headTopY + 2, '#FFB000');
      setPx(fxBuf, Math.min(46, bx + bw + 3), headTopY - 1, '#FFB000');
    }
    const alertX = Math.max(3, bx - 2);
    const alertY = Math.max(2, lidY - 6);
    fillRectPx(fxBuf, alertX, alertY, 2, 3, '#FFB000');
    fillRectPx(fxBuf, alertX, alertY + 4, 2, 1, '#FF3B5C');

    // Ground slam dust puffs on squash impact frame 4
    if (cf === 4 || cf === 0) {
      fillRectPx(fxBuf, Math.max(1, bx - 4), groundY - 2, 3, 2, '#7D8B99');
      fillRectPx(fxBuf, Math.min(44, bx + bw + 2), groundY - 2, 3, 2, '#7D8B99');
    }
  }

  // Rising pixel vapor/steam from cup-warmer top vents AND hot glass cup
  if (!isCrazy) {
    const topVentShift = f % 3;
    drawSteamWisp(
      fxBuf,
      18,
      9 - (topVentShift % 2),
      mode === 'brewing' ? 7 : 5,
      f,
      '#DCE7EF',
      '#7D8B99'
    );
    drawSteamWisp(
      fxBuf,
      29,
      9 - ((topVentShift + 1) % 2),
      mode === 'brewing' ? 6 : 4,
      f + 2,
      '#DCE7EF',
      '#7D8B99'
    );
  } else {
    drawSteamWisp(fxBuf, bayCenter, Math.max(4, lidY - 2), 6, f, '#FFFFFF', '#DCE7EF');
  }

  // Steam rising from glass cup in all running modes
  if (mode === 'ambient' || mode === 'ready' || effectiveProgress > 0.2) {
    drawSteamWisp(
      fxBuf,
      bayCenter,
      Math.max(4, cupTop - 2),
      mode === 'ready' ? 6 : 4,
      f + 1,
      '#FBF7EE',
      '#8FA2BA'
    );
  }

  // Steaming wand micro-vapor curl in ambient & brewing
  if (mode !== 'ready' && !reducedMotion) {
    setPx(fxBuf, bx + colW - 3, bayTopY + 9 + (f % 2), '#C8D3DE');
    if (f % 3 === 0) setPx(fxBuf, bx + colW - 4, bayTopY + 10, '#7D8B99');
  }

  // 11. Blit pixels onto canvas
  for (let y = 0; y < ESPRESSO_GRID_SIZE; y++) {
    for (let x = 0; x < ESPRESSO_GRID_SIZE; x++) {
      const idx = y * ESPRESSO_GRID_SIZE + x;
      const col = fxBuf[idx] ?? outBuf[idx];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
