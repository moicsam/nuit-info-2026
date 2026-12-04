export type TuxEraYear = 2010 | 2017 | 2024 | 2030 | 2032;
export type TuxMood = 'idle' | 'jumping' | 'happy' | 'sad' | 'alert' | 'caffeinated' | 'tired';

export const TUX_GRID_SIZE = 48;

type PixelBuffer = (string | null)[];

interface ScarfPalette {
  base: string;
  hi: string;
  shade: string;
}

const ERA_SCARVES: Record<TuxEraYear, ScarfPalette> = {
  2010: { base: '#FFB000', hi: '#FFE066', shade: '#B87300' },
  2017: { base: '#FF3B5C', hi: '#FF8AA0', shade: '#A61C36' },
  2024: { base: '#38E4FF', hi: '#A6F4FF', shade: '#128FA8' },
  2030: { base: '#C78BFF', hi: '#E9D1FF', shade: '#7843B0' },
  2032: { base: '#FF9F1C', hi: '#FFE066', shade: '#B86200' },
};

const PALETTE = {
  outline: '#05070B',
  plumageDeep: '#131B28',
  plumageMid: '#1F2D42',
  plumageLit: '#324868',
  plumageRim: '#4A658A',
  bellyHi: '#FBF7EE',
  bellyBase: '#ECE5D5',
  bellyShade: '#C5BEB0',
  beakHi: '#FFE169',
  beakBase: '#FF9F1C',
  beakShade: '#CC6600',
  mouthOpen: '#D94B64',
  sclera: '#FFFFFF',
  pupil: '#0C1220',
  irisGlint: '#6BD4FF',
  alertPupil: '#FF3B5C',
  blush: '#FF6B8B',
  silverHi: '#DCE5F2',
  silverShade: '#8FA2BA',
  sparkleGold: '#FFE066',
  sparkleGreen: '#38FF7A',
  sparkleWhite: '#FFFFFF',
  tearCore: '#C8F6FF',
  tearEdge: '#4DE8FF',
  dustHi: '#7D8B99',
  dustLow: '#495461',
  gloomHi: '#5B6D82',
  gloomLow: '#354354',
} as const;

const FRAME_COUNTS: Record<TuxMood, number> = {
  idle: 16,
  jumping: 10,
  happy: 8,
  sad: 12,
  alert: 8,
  caffeinated: 12,
  tired: 12,
};

export function getMoodFrameCount(mood: TuxMood): number {
  return FRAME_COUNTS[mood];
}

function createBuffer(): PixelBuffer {
  return new Array<string | null>(TUX_GRID_SIZE * TUX_GRID_SIZE).fill(null);
}

function setPx(buf: PixelBuffer, x: number, y: number, color: string): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= TUX_GRID_SIZE || iy < 0 || iy >= TUX_GRID_SIZE) return;
  buf[iy * TUX_GRID_SIZE + ix] = color;
}

function getPx(buf: PixelBuffer, x: number, y: number): string | null {
  if (x < 0 || x >= TUX_GRID_SIZE || y < 0 || y >= TUX_GRID_SIZE) return null;
  return buf[y * TUX_GRID_SIZE + x];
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

function fillEllipsePx(
  buf: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  colorFn: string | ((px: number, py: number, nx: number, ny: number) => string | null)
): void {
  const minX = Math.floor(cx - rx);
  const maxX = Math.ceil(cx + rx);
  const minY = Math.floor(cy - ry);
  const maxY = Math.ceil(cy + ry);
  const safeRx = Math.max(0.5, rx);
  const safeRy = Math.max(0.5, ry);

  for (let py = minY; py <= maxY; py++) {
    for (let px = minX; px <= maxX; px++) {
      const nx = (px - cx) / safeRx;
      const ny = (py - cy) / safeRy;
      if (nx * nx + ny * ny <= 1.0) {
        const col = typeof colorFn === 'string' ? colorFn : colorFn(px, py, nx, ny);
        if (col) setPx(buf, px, py, col);
      }
    }
  }
}

function fillLinePx(
  buf: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const sx = ix0 < ix1 ? 1 : -1;
  const dy = -Math.abs(iy1 - iy0);
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;

  for (;;) {
    setPx(buf, ix0, iy0, color);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ix0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

function applyOutline(charBuf: PixelBuffer, outBuf: PixelBuffer, rimColor: string): void {
  const plumageSet = new Set<string>([
    PALETTE.plumageDeep,
    PALETTE.plumageMid,
    PALETTE.plumageLit,
  ]);

  for (let y = 0; y < TUX_GRID_SIZE; y++) {
    for (let x = 0; x < TUX_GRID_SIZE; x++) {
      const idx = y * TUX_GRID_SIZE + x;
      const c = charBuf[idx];
      if (c) {
        outBuf[idx] = c;
        // Subtle cool backlight rim on top/outer plumage pixels so silhouette pops off void bg
        if (plumageSet.has(c)) {
          const topEmpty = y === 0 || !charBuf[(y - 1) * TUX_GRID_SIZE + x];
          const leftEmpty = x === 0 || !charBuf[y * TUX_GRID_SIZE + (x - 1)];
          if (topEmpty || (leftEmpty && y < 30)) {
            outBuf[idx] = rimColor;
          }
        }
      } else {
        const nTop = getPx(charBuf, x, y - 1);
        const nBot = getPx(charBuf, x, y + 1);
        const nLeft = getPx(charBuf, x - 1, y);
        const nRight = getPx(charBuf, x + 1, y);
        if (nTop || nBot || nLeft || nRight) {
          outBuf[idx] = PALETTE.outline;
        }
      }
    }
  }
}

function drawSparkle(buf: PixelBuffer, cx: number, cy: number, phase: number, color: string): void {
  const mode = phase % 3;
  if (mode === 0) {
    setPx(buf, cx, cy, PALETTE.sparkleWhite);
    setPx(buf, cx - 1, cy, color);
    setPx(buf, cx + 1, cy, color);
    setPx(buf, cx, cy - 1, color);
    setPx(buf, cx, cy + 1, color);
  } else if (mode === 1) {
    setPx(buf, cx, cy, PALETTE.sparkleWhite);
    setPx(buf, cx - 2, cy, color);
    setPx(buf, cx - 1, cy, PALETTE.sparkleWhite);
    setPx(buf, cx + 1, cy, PALETTE.sparkleWhite);
    setPx(buf, cx + 2, cy, color);
    setPx(buf, cx, cy - 2, color);
    setPx(buf, cx, cy - 1, PALETTE.sparkleWhite);
    setPx(buf, cx, cy + 1, PALETTE.sparkleWhite);
    setPx(buf, cx, cy + 2, color);
  } else {
    setPx(buf, cx, cy, color);
    setPx(buf, cx - 1, cy - 1, color);
    setPx(buf, cx + 1, cy - 1, color);
    setPx(buf, cx - 1, cy + 1, color);
    setPx(buf, cx + 1, cy + 1, color);
  }
}

function drawFoot(buf: PixelBuffer, cx: number, y: number, splayed: boolean, dangling: boolean): void {
  if (dangling) {
    fillRectPx(buf, cx - 1, y, 3, 2, PALETTE.beakBase);
    setPx(buf, cx, y, PALETTE.beakHi);
    setPx(buf, cx - 1, y + 2, PALETTE.beakShade);
    setPx(buf, cx + 1, y + 2, PALETTE.beakShade);
    return;
  }
  const spread = splayed ? 1 : 0;
  fillRectPx(buf, cx - 2 - spread, y, 5 + spread * 2, 1, PALETTE.beakHi);
  fillRectPx(buf, cx - 3 - spread, y + 1, 7 + spread * 2, 1, PALETTE.beakBase);
  setPx(buf, cx - 3 - spread, y + 1, PALETTE.beakShade);
  setPx(buf, cx + 3 + spread, y + 1, PALETTE.beakShade);
}

function drawWing(
  buf: PixelBuffer,
  side: -1 | 1,
  anchorX: number,
  anchorY: number,
  pose: 'rest' | 'tuck' | 'up' | 'flap' | 'droop'
): void {
  let tipX = anchorX + side * 4;
  let tipY = anchorY + 7;
  let thickness = 2;

  if (pose === 'tuck') {
    tipX = anchorX + side * 2;
    tipY = anchorY + 6;
  } else if (pose === 'up') {
    tipX = anchorX + side * 6;
    tipY = anchorY - 7;
    thickness = 2;
  } else if (pose === 'flap') {
    tipX = anchorX + side * 7;
    tipY = anchorY - 2;
    thickness = 2;
  } else if (pose === 'droop') {
    tipX = anchorX + side * 2;
    tipY = anchorY + 9;
  }

  // Draw core wing wedge using interpolated thick segments
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = Math.round(anchorX + (tipX - anchorX) * t);
    const y = Math.round(anchorY + (tipY - anchorY) * t);
    const r = t < 0.65 ? thickness : 1;
    const tone =
      t < 0.35
        ? PALETTE.plumageLit
        : t < 0.78
          ? PALETTE.plumageMid
          : PALETTE.plumageDeep;
    for (let dy = -1; dy <= r - 1; dy++) {
      for (let dx = -1; dx <= r - 1; dx++) {
        setPx(buf, x + dx, y + dy, tone);
      }
    }
  }
}

interface PoseParams {
  liftY: number;
  squashX: number;
  squashY: number;
  headBobY: number;
  leanX: number;
  wingLeft: 'rest' | 'tuck' | 'up' | 'flap' | 'droop';
  wingRight: 'rest' | 'tuck' | 'up' | 'flap' | 'droop';
  scarfTailDx: number;
  scarfTailDy: number;
  footSplay: boolean;
  footDangle: boolean;
  eyeState: 'open' | 'blink' | 'squint' | 'wide' | 'happy' | 'sad' | 'alert' | 'caffeinated' | 'tired';
  beakState: 'normal' | 'open' | 'sad';
  blush: boolean;
}

function getPose(mood: TuxMood, frame: number): PoseParams {
  const f = ((frame % FRAME_COUNTS[mood]) + FRAME_COUNTS[mood]) % FRAME_COUNTS[mood];

  if (mood === 'idle') {
    const breathe = f >= 4 && f <= 10 ? 1 : 0;
    const blink = f === 12 || f === 13;
    const scarfWave = f % 8 < 4 ? 0 : -1;
    return {
      liftY: 0,
      squashX: 0,
      squashY: 0,
      headBobY: breathe,
      leanX: 0,
      wingLeft: breathe ? 'flap' : 'rest',
      wingRight: breathe ? 'flap' : 'rest',
      scarfTailDx: 0,
      scarfTailDy: scarfWave,
      footSplay: false,
      footDangle: false,
      eyeState: blink ? 'blink' : 'open',
      beakState: 'normal',
      blush: false,
    };
  }

  if (mood === 'jumping') {
    // 10-frame jump arc: anticipation squash -> stretch launch -> apex float -> descent -> landing squash
    switch (f) {
      case 0:
      case 1:
        return {
          liftY: 0,
          squashX: 1,
          squashY: -1,
          headBobY: 2,
          leanX: 0,
          wingLeft: 'tuck',
          wingRight: 'tuck',
          scarfTailDx: -1,
          scarfTailDy: 1,
          footSplay: true,
          footDangle: false,
          eyeState: 'squint',
          beakState: 'normal',
          blush: false,
        };
      case 2:
        return {
          liftY: 4,
          squashX: -1,
          squashY: 1,
          headBobY: -1,
          leanX: 0,
          wingLeft: 'flap',
          wingRight: 'flap',
          scarfTailDx: 1,
          scarfTailDy: 2,
          footSplay: false,
          footDangle: true,
          eyeState: 'wide',
          beakState: 'open',
          blush: false,
        };
      case 3:
      case 4:
      case 5:
        return {
          liftY: f === 4 ? 9 : 8,
          squashX: 0,
          squashY: 0,
          headBobY: 0,
          leanX: 0,
          wingLeft: f === 4 ? 'up' : 'flap',
          wingRight: f === 4 ? 'up' : 'flap',
          scarfTailDx: 2,
          scarfTailDy: 2,
          footSplay: false,
          footDangle: true,
          eyeState: 'wide',
          beakState: 'open',
          blush: true,
        };
      case 6:
        return {
          liftY: 4,
          squashX: -1,
          squashY: 1,
          headBobY: 0,
          leanX: 0,
          wingLeft: 'up',
          wingRight: 'up',
          scarfTailDx: 1,
          scarfTailDy: -1,
          footSplay: false,
          footDangle: true,
          eyeState: 'wide',
          beakState: 'normal',
          blush: false,
        };
      case 7:
      case 8:
        return {
          liftY: 0,
          squashX: 2,
          squashY: -2,
          headBobY: 2,
          leanX: 0,
          wingLeft: 'flap',
          wingRight: 'flap',
          scarfTailDx: 1,
          scarfTailDy: -1,
          footSplay: true,
          footDangle: false,
          eyeState: 'happy',
          beakState: 'open',
          blush: true,
        };
      default:
        return {
          liftY: 0,
          squashX: 0,
          squashY: 0,
          headBobY: 0,
          leanX: 0,
          wingLeft: 'rest',
          wingRight: 'rest',
          scarfTailDx: 0,
          scarfTailDy: 0,
          footSplay: false,
          footDangle: false,
          eyeState: 'open',
          beakState: 'normal',
          blush: true,
        };
    }
  }

  if (mood === 'happy') {
    // 8-frame rhythmic cheerful bounce with ^ ^ crescent eyes & raised flippers
    const lifts = [0, 3, 5, 2, 0, 2, 4, 1];
    const liftsY = lifts[f];
    const tilt = f === 2 ? -1 : f === 6 ? 1 : 0;
    const isSquash = f === 0 || f === 4;
    return {
      liftY: liftsY,
      squashX: isSquash ? 1 : 0,
      squashY: isSquash ? -1 : 0,
      headBobY: isSquash ? 1 : 0,
      leanX: tilt,
      wingLeft: f % 2 === 0 ? 'up' : 'flap',
      wingRight: f % 2 === 0 ? 'up' : 'flap',
      scarfTailDx: 1,
      scarfTailDy: liftsY > 2 ? 1 : -1,
      footSplay: isSquash,
      footDangle: liftsY > 2,
      eyeState: 'happy',
      beakState: 'open',
      blush: true,
    };
  }

  if (mood === 'sad') {
    // 12-frame deflated slump, trembling shoulders, falling tears
    const sigh = f >= 4 && f <= 9 ? 1 : 0;
    const tremble = f === 5 || f === 7 ? 1 : 0;
    return {
      liftY: 0,
      squashX: 1,
      squashY: -1,
      headBobY: 2 + sigh,
      leanX: tremble ? -1 : 0,
      wingLeft: 'droop',
      wingRight: 'droop',
      scarfTailDx: -1,
      scarfTailDy: 3,
      footSplay: false,
      footDangle: false,
      eyeState: 'sad',
      beakState: 'sad',
      blush: false,
    };
  }

  if (mood === 'caffeinated') {
    // 12-frame hyper-awake energetic caffeine buzz with snappy hops & turbo wing flaps
    const hops = [0, 2, 4, 2, 0, 3, 5, 2, 0, 2, 4, 1];
    const buzzX = f % 2 === 0 ? -1 : 1;
    const liftY = hops[f];
    return {
      liftY,
      squashX: liftY === 0 ? 1 : 0,
      squashY: liftY === 0 ? -1 : 0,
      headBobY: liftY === 0 ? 1 : 0,
      leanX: buzzX,
      wingLeft: f % 2 === 0 ? 'up' : 'flap',
      wingRight: f % 2 === 1 ? 'up' : 'flap',
      scarfTailDx: 2,
      scarfTailDy: f % 2 === 0 ? -2 : 1,
      footSplay: liftY === 0,
      footDangle: liftY > 1,
      eyeState: 'caffeinated',
      beakState: 'open',
      blush: true,
    };
  }

  if (mood === 'tired') {
    // 12-frame sleepy fatigued droop with heavy eyelids & z Z
    const droop = f >= 5 && f <= 10 ? 2 : 1;
    const blink = f >= 8 && f <= 10;
    return {
      liftY: 0,
      squashX: 1,
      squashY: -1,
      headBobY: droop,
      leanX: 0,
      wingLeft: 'droop',
      wingRight: 'droop',
      scarfTailDx: -1,
      scarfTailDy: 3,
      footSplay: false,
      footDangle: false,
      eyeState: blink ? 'blink' : 'tired',
      beakState: 'sad',
      blush: false,
    };
  }

  // 'alert' fallback (focused tense stance)
  const bob = f % 4 < 2 ? 0 : 1;
  return {
    liftY: bob,
    squashX: 0,
    squashY: 0,
    headBobY: bob,
    leanX: 0,
    wingLeft: 'flap',
    wingRight: 'flap',
    scarfTailDx: 1,
    scarfTailDy: -1,
    footSplay: true,
    footDangle: false,
    eyeState: 'alert',
    beakState: 'normal',
    blush: false,
  };
}

export interface RenderTuxOptions {
  era: TuxEraYear;
  mood: TuxMood;
  frame: number;
  reducedMotion?: boolean;
}

export function renderTuxFrame(
  ctx: CanvasRenderingContext2D,
  { era, mood, frame, reducedMotion = false }: RenderTuxOptions
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, TUX_GRID_SIZE, TUX_GRID_SIZE);

  // Representative crisp keyframes when prefers-reduced-motion is active
  const staticFrameMap: Record<TuxMood, number> = {
    idle: 0,
    jumping: 4,
    happy: 2,
    sad: 4,
    alert: 0,
    caffeinated: 2,
    tired: 3,
  };
  const activeFrame = reducedMotion ? staticFrameMap[mood] : frame;
  const pose = getPose(mood, activeFrame);
  const scarf = ERA_SCARVES[era];

  const charBuf = createBuffer();
  const outBuf = createBuffer();
  const fxBuf = createBuffer();

  const groundY = 43;
  const bodyCx = 24 + pose.leanX;
  const bodyCy = 32 - pose.liftY - Math.min(0, pose.squashY);
  const bodyRx = 9 + pose.squashX;
  const bodyRy = 8 + pose.squashY;

  const headCx = 24 + pose.leanX;
  const headCy = 19 - pose.liftY + pose.headBobY;
  const headRx = 9 + (pose.squashX > 1 ? 1 : 0);
  const headRy = 7;

  // 1. Ground shadow (drawn directly on ctx before outlined character)
  const shadowRx = Math.max(4, 10 - Math.floor(pose.liftY * 0.55));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  for (let sy = groundY; sy <= groundY + 1; sy++) {
    for (let sx = 24 - shadowRx; sx <= 24 + shadowRx; sx++) {
      const dx = (sx - 24) / shadowRx;
      const dy = (sy - (groundY + 0.5)) / 1.2;
      if (dx * dx + dy * dy <= 1.0) {
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
  }

  // 2. Feet (behind lower belly edge)
  const footY = pose.footDangle ? bodyCy + bodyRy - 1 : groundY - 1;
  drawFoot(charBuf, bodyCx - 4, footY, pose.footSplay, pose.footDangle);
  drawFoot(charBuf, bodyCx + 4, footY, pose.footSplay, pose.footDangle);

  // 3. Flippers (behind torso rim)
  drawWing(charBuf, -1, bodyCx - bodyRx + 1, bodyCy - 2, pose.wingLeft);
  drawWing(charBuf, 1, bodyCx + bodyRx - 1, bodyCy - 2, pose.wingRight);

  // 4. Torso plumage with hue-shifted top-left key light
  fillEllipsePx(charBuf, bodyCx, bodyCy, bodyRx, bodyRy, (_px, _py, nx, ny) => {
    if (nx + ny < -0.55) return PALETTE.plumageLit;
    if (ny > 0.55 || nx > 0.6) return PALETTE.plumageDeep;
    return PALETTE.plumageMid;
  });

  // 5. Warm cream belly with lower shadow crescent
  fillEllipsePx(
    charBuf,
    bodyCx,
    bodyCy + 1,
    Math.max(5, bodyRx - 3),
    Math.max(5, bodyRy - 1),
    (_px, _py, nx, ny) => {
      if (ny > 0.58) return PALETTE.bellyShade;
      if (nx < -0.25 && ny < 0.25) return PALETTE.bellyHi;
      return PALETTE.bellyBase;
    }
  );

  // 6. Head plumage
  fillEllipsePx(charBuf, headCx, headCy, headRx, headRy, (_px, _py, nx, ny) => {
    if (nx + ny < -0.55) return PALETTE.plumageLit;
    if (ny > 0.6) return PALETTE.plumageDeep;
    return PALETTE.plumageMid;
  });

  // 7. Crown tuft (young in 2010, silver veteran tuft 2017+)
  const tuftColor = era >= 2017 ? PALETTE.silverHi : PALETTE.plumageLit;
  const tuftShade = era >= 2017 ? PALETTE.silverShade : PALETTE.plumageMid;
  setPx(charBuf, headCx, headCy - headRy - 1, tuftColor);
  setPx(charBuf, headCx + 1, headCy - headRy - 2, tuftColor);
  setPx(charBuf, headCx - 1, headCy - headRy - 1, tuftShade);

  // 8. Cream facial mask (two overlapping cheek/eye circles + chin bridge)
  fillEllipsePx(charBuf, headCx - 3, headCy + 1, 3.6, 3.8, PALETTE.bellyBase);
  fillEllipsePx(charBuf, headCx + 3, headCy + 1, 3.6, 3.8, PALETTE.bellyBase);
  fillRectPx(charBuf, headCx - 4, headCy - 1, 9, 5, PALETTE.bellyHi);
  fillRectPx(charBuf, headCx - 5, headCy + 2, 11, 3, PALETTE.bellyBase);

  // 9. Rosy pixel cheeks for happy/jump states
  if (pose.blush) {
    fillRectPx(charBuf, headCx - 7, headCy + 2, 2, 1, PALETTE.blush);
    fillRectPx(charBuf, headCx + 6, headCy + 2, 2, 1, PALETTE.blush);
  }

  // 10. Eyes (left around headCx - 4, right around headCx + 3)
  const leftEyeX = headCx - 4;
  const rightEyeX = headCx + 2;
  const eyeY = headCy - 1;

  if (pose.eyeState === 'blink') {
    fillRectPx(charBuf, leftEyeX, eyeY + 1, 3, 1, PALETTE.pupil);
    fillRectPx(charBuf, rightEyeX, eyeY + 1, 3, 1, PALETTE.pupil);
  } else if (pose.eyeState === 'squint') {
    // > < determined squint before jump launch
    setPx(charBuf, leftEyeX, eyeY, PALETTE.pupil);
    setPx(charBuf, leftEyeX + 1, eyeY + 1, PALETTE.pupil);
    setPx(charBuf, leftEyeX, eyeY + 2, PALETTE.pupil);
    setPx(charBuf, rightEyeX + 2, eyeY, PALETTE.pupil);
    setPx(charBuf, rightEyeX + 1, eyeY + 1, PALETTE.pupil);
    setPx(charBuf, rightEyeX + 2, eyeY + 2, PALETTE.pupil);
  } else if (pose.eyeState === 'happy') {
    // Joyful ^ ^ crescent smile eyes
    setPx(charBuf, leftEyeX, eyeY + 1, PALETTE.pupil);
    setPx(charBuf, leftEyeX + 1, eyeY, PALETTE.pupil);
    setPx(charBuf, leftEyeX + 2, eyeY + 1, PALETTE.pupil);
    setPx(charBuf, rightEyeX, eyeY + 1, PALETTE.pupil);
    setPx(charBuf, rightEyeX + 1, eyeY, PALETTE.pupil);
    setPx(charBuf, rightEyeX + 2, eyeY + 1, PALETTE.pupil);
  } else if (pose.eyeState === 'sad') {
    // Drooping worried inner brows + teary glossy eyes
    setPx(charBuf, leftEyeX, eyeY, PALETTE.plumageDeep);
    setPx(charBuf, leftEyeX + 1, eyeY - 1, PALETTE.plumageDeep);
    setPx(charBuf, leftEyeX + 2, eyeY - 1, PALETTE.plumageMid);
    setPx(charBuf, rightEyeX, eyeY - 1, PALETTE.plumageMid);
    setPx(charBuf, rightEyeX + 1, eyeY - 1, PALETTE.plumageDeep);
    setPx(charBuf, rightEyeX + 2, eyeY, PALETTE.plumageDeep);

    fillRectPx(charBuf, leftEyeX, eyeY + 1, 3, 2, PALETTE.pupil);
    fillRectPx(charBuf, rightEyeX, eyeY + 1, 3, 2, PALETTE.pupil);
    setPx(charBuf, leftEyeX, eyeY + 1, PALETTE.tearCore);
    setPx(charBuf, rightEyeX, eyeY + 1, PALETTE.tearCore);
    setPx(charBuf, leftEyeX + 1, eyeY + 3, PALETTE.tearEdge);
    setPx(charBuf, rightEyeX + 1, eyeY + 3, PALETTE.tearEdge);
  } else if (pose.eyeState === 'wide') {
    // Extra-bright mid-air excitement eyes
    fillRectPx(charBuf, leftEyeX, eyeY - 1, 3, 4, PALETTE.pupil);
    fillRectPx(charBuf, rightEyeX, eyeY - 1, 3, 4, PALETTE.pupil);
    setPx(charBuf, leftEyeX, eyeY - 1, PALETTE.sclera);
    setPx(charBuf, rightEyeX, eyeY - 1, PALETTE.sclera);
    setPx(charBuf, leftEyeX + 2, eyeY + 2, PALETTE.irisGlint);
    setPx(charBuf, rightEyeX + 2, eyeY + 2, PALETTE.irisGlint);
  } else if (pose.eyeState === 'tired') {
    // Half-lidded drowsy sleepy eyes
    fillRectPx(charBuf, leftEyeX, eyeY, 3, 1, PALETTE.plumageDeep);
    fillRectPx(charBuf, rightEyeX, eyeY, 3, 1, PALETTE.plumageDeep);
    fillRectPx(charBuf, leftEyeX, eyeY + 1, 3, 1, PALETTE.pupil);
    fillRectPx(charBuf, rightEyeX, eyeY + 1, 3, 1, PALETTE.pupil);
    setPx(charBuf, leftEyeX, eyeY + 1, PALETTE.silverHi);
    setPx(charBuf, rightEyeX, eyeY + 1, PALETTE.silverHi);
  } else if (pose.eyeState === 'caffeinated') {
    // Hyper-awake 4x4 wide-open eyes with bright electric iris ring and centered micro-pupils
    fillRectPx(charBuf, leftEyeX - 1, eyeY - 1, 4, 4, PALETTE.sclera);
    fillRectPx(charBuf, rightEyeX, eyeY - 1, 4, 4, PALETTE.sclera);
    fillRectPx(charBuf, leftEyeX, eyeY, 2, 2, PALETTE.pupil);
    fillRectPx(charBuf, rightEyeX + 1, eyeY, 2, 2, PALETTE.pupil);
    setPx(charBuf, leftEyeX, eyeY, PALETTE.sparkleWhite);
    setPx(charBuf, rightEyeX + 1, eyeY, PALETTE.sparkleWhite);
    setPx(charBuf, leftEyeX - 1, eyeY + 2, PALETTE.irisGlint);
    setPx(charBuf, rightEyeX + 3, eyeY + 2, PALETTE.irisGlint);
    setPx(charBuf, leftEyeX + 2, eyeY - 1, PALETTE.sparkleGold);
    setPx(charBuf, rightEyeX, eyeY - 1, PALETTE.sparkleGold);
  } else {
    // 'open' or 'alert' expressive 3x3 eyes with specular catchlight
    const pupilCol = pose.eyeState === 'alert' ? PALETTE.alertPupil : PALETTE.pupil;
    fillRectPx(charBuf, leftEyeX, eyeY, 3, 3, pupilCol);
    fillRectPx(charBuf, rightEyeX, eyeY, 3, 3, pupilCol);
    setPx(charBuf, leftEyeX, eyeY, PALETTE.sclera);
    setPx(charBuf, rightEyeX, eyeY, PALETTE.sclera);
    setPx(charBuf, leftEyeX + 2, eyeY + 2, PALETTE.irisGlint);
    setPx(charBuf, rightEyeX + 2, eyeY + 2, PALETTE.irisGlint);
  }

  // 11. Era aging accessories (2017 visor glasses, 2024 silver beard, 2030 cyber visor)
  if (era === 2017 || era === 2024) {
    fillRectPx(charBuf, headCx - 6, eyeY - 1, 5, 1, scarf.hi);
    fillRectPx(charBuf, headCx + 1, eyeY - 1, 5, 1, scarf.hi);
    setPx(charBuf, headCx, eyeY, scarf.base);
  }
  if (era >= 2024) {
    fillRectPx(charBuf, headCx - 3, headCy + 5, 7, 1, PALETTE.silverHi);
    fillRectPx(charBuf, headCx - 2, headCy + 6, 5, 1, PALETTE.silverShade);
  }
  if (era >= 2030) {
    if (pose.eyeState === 'caffeinated' || pose.eyeState === 'tired') {
      fillRectPx(charBuf, headCx - 6, eyeY - 1, 13, 1, scarf.base);
      fillRectPx(charBuf, headCx - 5, eyeY - 1, 4, 1, scarf.hi);
    } else {
      fillRectPx(charBuf, headCx - 6, eyeY, 13, 2, scarf.base);
      fillRectPx(charBuf, headCx - 5, eyeY, 4, 1, scarf.hi);
    }
  }

  // 12. Sculpted 3-tone beak
  const beakY = headCy + 2;
  if (pose.beakState === 'open') {
    fillRectPx(charBuf, headCx - 2, beakY, 5, 1, PALETTE.beakHi);
    fillRectPx(charBuf, headCx - 1, beakY + 1, 3, 1, PALETTE.mouthOpen);
    fillRectPx(charBuf, headCx - 1, beakY + 2, 3, 1, PALETTE.beakShade);
  } else if (pose.beakState === 'sad') {
    fillRectPx(charBuf, headCx - 1, beakY + 1, 3, 1, PALETTE.beakBase);
    setPx(charBuf, headCx - 2, beakY + 2, PALETTE.beakShade);
    setPx(charBuf, headCx + 2, beakY + 2, PALETTE.beakShade);
    setPx(charBuf, headCx, beakY, PALETTE.beakHi);
  } else {
    fillRectPx(charBuf, headCx - 2, beakY, 5, 1, PALETTE.beakBase);
    fillRectPx(charBuf, headCx - 1, beakY, 3, 1, PALETTE.beakHi);
    fillRectPx(charBuf, headCx - 1, beakY + 1, 3, 1, PALETTE.beakShade);
  }

  // 13. Animated 3-shade Scarf around neck + trailing scarf tail
  const neckY = Math.round((headCy + headRy + bodyCy - bodyRy + 2) / 2);
  fillRectPx(charBuf, headCx - 6, neckY - 1, 13, 1, scarf.hi);
  fillRectPx(charBuf, headCx - 7, neckY, 15, 2, scarf.base);
  fillRectPx(charBuf, headCx - 6, neckY + 2, 13, 1, scarf.shade);

  const tailStartX = headCx + 6;
  const tailEndX = tailStartX + 4 + pose.scarfTailDx;
  const tailEndY = neckY + 2 + pose.scarfTailDy;
  fillLinePx(charBuf, tailStartX, neckY, tailEndX, tailEndY, scarf.base);
  fillLinePx(charBuf, tailStartX, neckY + 1, tailEndX, tailEndY + 1, scarf.shade);
  setPx(charBuf, tailStartX + 1, neckY, scarf.hi);

  // 14. Outline & subtle backlight rim
  applyOutline(charBuf, outBuf, PALETTE.plumageRim);

  // 15. Crisp pixel particles layer (rendered without thick character outline)
  if (mood === 'happy') {
    const f = activeFrame % 8;
    drawSparkle(fxBuf, headCx - 13, headCy - 7 - (f % 2), f, PALETTE.sparkleGold);
    drawSparkle(fxBuf, headCx + 13, headCy - 8 + ((f + 1) % 2), f + 1, PALETTE.sparkleGreen);
    drawSparkle(fxBuf, headCx + 1, Math.max(2, headCy - headRy - 6 - (f % 2)), f + 2, PALETTE.sparkleGold);
    drawSparkle(fxBuf, headCx - 15, bodyCy - 4, f + 1, PALETTE.sparkleGreen);
  } else if (mood === 'jumping') {
    const f = activeFrame % 10;
    // Takeoff dust puff (frames 2-3) and landing impact dust (frames 7-8)
    if (f === 2 || f === 3) {
      const spread = f - 1;
      fillRectPx(fxBuf, 14 - spread, groundY - 2, 2, 2, PALETTE.dustHi);
      fillRectPx(fxBuf, 32 + spread, groundY - 2, 2, 2, PALETTE.dustHi);
      setPx(fxBuf, 12 - spread, groundY - 1, PALETTE.dustLow);
      setPx(fxBuf, 35 + spread, groundY - 1, PALETTE.dustLow);
    } else if (f === 7 || f === 8) {
      const spread = f - 6;
      fillRectPx(fxBuf, 11 - spread, groundY - 2, 3, 2, PALETTE.dustHi);
      fillRectPx(fxBuf, 34 + spread, groundY - 2, 3, 2, PALETTE.dustHi);
      setPx(fxBuf, 10 - spread, groundY - 3, PALETTE.dustLow);
      setPx(fxBuf, 37 + spread, groundY - 3, PALETTE.dustLow);
    } else if (f === 4 || f === 5) {
      drawSparkle(fxBuf, headCx - 11, headCy - 4, f, PALETTE.sparkleGold);
      drawSparkle(fxBuf, headCx + 11, headCy - 4, f + 1, PALETTE.sparkleGold);
    }
  } else if (mood === 'sad') {
    const f = activeFrame % 12;
    // Staggered falling pixel teardrops from left and right eyes to floor
    const startY = eyeY + 4;
    const dropSpan = groundY - startY;
    const leftProgress = (f % 6) / 5;
    const rightProgress = ((f + 3) % 6) / 5;
    const lDropY = Math.round(startY + dropSpan * leftProgress);
    const rDropY = Math.round(startY + dropSpan * rightProgress);

    setPx(fxBuf, headCx - 4, lDropY, PALETTE.tearCore);
    setPx(fxBuf, headCx - 4, lDropY - 1, PALETTE.tearEdge);
    setPx(fxBuf, headCx + 4, rDropY, PALETTE.tearCore);
    setPx(fxBuf, headCx + 4, rDropY - 1, PALETTE.tearEdge);

    // Tiny tear puddle splash when drop hits ground
    if (leftProgress >= 0.9) {
      setPx(fxBuf, headCx - 5, groundY - 1, PALETTE.tearEdge);
      setPx(fxBuf, headCx - 3, groundY - 1, PALETTE.tearEdge);
    }
    if (rightProgress >= 0.9) {
      setPx(fxBuf, headCx + 3, groundY - 1, PALETTE.tearEdge);
      setPx(fxBuf, headCx + 5, groundY - 1, PALETTE.tearEdge);
    }

    // Subtle gloomy sigh cloud above right crown
    const puffY = headCy - headRy - 4 - (f % 4 < 2 ? 0 : 1);
    fillRectPx(fxBuf, headCx + 6, puffY, 5, 2, PALETTE.gloomLow);
    fillRectPx(fxBuf, headCx + 7, puffY - 1, 3, 2, PALETTE.gloomHi);
  } else if (mood === 'caffeinated') {
    const f = activeFrame % 12;
    // Pixel lightning bolts left & right
    const boltLx = Math.max(3, headCx - 15);
    const boltRx = Math.min(43, headCx + 14);
    const boltY = Math.max(4, headCy - 5 - (f % 2));
    if (f % 3 !== 2) {
      setPx(fxBuf, boltLx + 1, boltY, PALETTE.sparkleGold);
      setPx(fxBuf, boltLx, boltY + 1, PALETTE.sparkleGold);
      setPx(fxBuf, boltLx + 1, boltY + 1, PALETTE.sparkleWhite);
      setPx(fxBuf, boltLx + 2, boltY + 2, PALETTE.sparkleGold);
      setPx(fxBuf, boltLx + 1, boltY + 3, PALETTE.sparkleGold);
    }
    if ((f + 1) % 3 !== 2) {
      setPx(fxBuf, boltRx, boltY, PALETTE.sparkleGold);
      setPx(fxBuf, boltRx + 1, boltY + 1, PALETTE.sparkleGold);
      setPx(fxBuf, boltRx, boltY + 1, PALETTE.sparkleWhite);
      setPx(fxBuf, boltRx - 1, boltY + 2, PALETTE.sparkleGold);
      setPx(fxBuf, boltRx, boltY + 3, PALETTE.sparkleGold);
    }
    // Electric emerald sparkles + rising hot coffee steam curls above crown
    drawSparkle(fxBuf, headCx, Math.max(2, headCy - headRy - 6 - (f % 2)), f, PALETTE.sparkleGreen);
    const steamY = Math.max(3, headCy - headRy - 3 - (f % 4));
    setPx(fxBuf, headCx - 7, steamY, PALETTE.bellyHi);
    setPx(fxBuf, headCx - 6, steamY - 1, PALETTE.silverShade);
    setPx(fxBuf, headCx + 7, steamY, PALETTE.bellyHi);
    setPx(fxBuf, headCx + 8, steamY - 1, PALETTE.silverShade);
  } else if (mood === 'tired') {
    const f = activeFrame % 12;
    const zRise = f % 4;
    const zx = Math.min(41, headCx + 7);
    const zy = Math.max(3, headCy - headRy - 3 - zRise);
    // Crisp 3x3 pixel 'z' rising right of crown
    fillRectPx(fxBuf, zx, zy, 3, 1, PALETTE.silverHi);
    setPx(fxBuf, zx + 1, zy + 1, PALETTE.silverShade);
    fillRectPx(fxBuf, zx, zy + 2, 3, 1, PALETTE.silverHi);
    // Larger staggered pixel 'Z' higher up
    const Zx = Math.min(43, headCx + 11);
    const Zy = Math.max(1, zy - 4);
    if (f % 6 < 4) {
      fillRectPx(fxBuf, Zx, Zy, 3, 1, PALETTE.irisGlint);
      setPx(fxBuf, Zx + 1, Zy + 1, PALETTE.silverHi);
      fillRectPx(fxBuf, Zx, Zy + 2, 3, 1, PALETTE.irisGlint);
    }
  }

  // 16. Blit character + particles onto crisp integer pixels
  for (let y = 0; y < TUX_GRID_SIZE; y++) {
    for (let x = 0; x < TUX_GRID_SIZE; x++) {
      const idx = y * TUX_GRID_SIZE + x;
      const col = fxBuf[idx] ?? outBuf[idx];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}
