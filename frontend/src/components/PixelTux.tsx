import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import {
  TUX_GRID_SIZE,
  getMoodFrameCount,
  renderTuxFrame,
  type TuxEraYear,
  type TuxMood,
} from './tuxRenderer';

export type { TuxEraYear, TuxMood };

interface PixelTuxProps {
  era?: TuxEraYear;
  mood?: TuxMood;
  size?: number;
  interactive?: boolean;
  sfxEnabled?: boolean;
  onJump?: () => void;
  className?: string;
}

const BASE_FRAME_MS = 100; // 10 FPS retro sprite animation cadence
const HYPER_FRAME_MS = 65; // ~15 FPS caffeinated buzz cadence

export const PixelTux: React.FC<PixelTuxProps> = ({
  era = 2010,
  mood = 'idle',
  size = 144,
  interactive = true,
  sfxEnabled = false,
  onJump,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef(0);
  const jumpTimerRef = useRef<number | null>(null);
  const [clickJumpActive, setClickJumpActive] = useState(false);

  const effectiveMood: TuxMood = clickJumpActive ? 'jumping' : mood;

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    frameRef.current = 0;
  }, [effectiveMood, era]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    renderTuxFrame(ctx, {
      era,
      mood: effectiveMood,
      frame: frameRef.current,
      reducedMotion,
    });

    if (reducedMotion) return;

    let rafId = 0;
    let lastTick = performance.now();
    const totalFrames = getMoodFrameCount(effectiveMood);
    const stepMs = effectiveMood === 'caffeinated' ? HYPER_FRAME_MS : BASE_FRAME_MS;

    const step = (now: number) => {
      if (now - lastTick >= stepMs) {
        lastTick = now;
        frameRef.current = (frameRef.current + 1) % totalFrames;
        renderTuxFrame(ctx, {
          era,
          mood: effectiveMood,
          frame: frameRef.current,
          reducedMotion: false,
        });
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [era, effectiveMood]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!interactive) return;

    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
    }
    frameRef.current = 0;
    setClickJumpActive(true);
    sfx.playJump(sfxEnabled);
    onJump?.();

    jumpTimerRef.current = window.setTimeout(() => {
      setClickJumpActive(false);
      jumpTimerRef.current = null;
    }, 1000);
  };

  const canvasNode = (
    <canvas
      ref={canvasRef}
      width={TUX_GRID_SIZE}
      height={TUX_GRID_SIZE}
      className={interactive ? undefined : className}
      data-tux-mood={interactive ? undefined : effectiveMood}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        imageRendering: 'pixelated',
        display: 'block',
      }}
      aria-hidden={interactive ? true : undefined}
      aria-label={interactive ? undefined : `Tux pixelisé ère ${era} (${effectiveMood})`}
    />
  );

  if (!interactive) {
    return canvasNode;
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
      data-tux-mood={effectiveMood}
      aria-label={`Tux pixelisé ère ${era} — cliquer pour sauter`}
      title="Cliquer pour faire sauter Tux"
      style={{
        background: 'transparent',
        border: 'none',
        padding: 0,
        margin: 0,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 0,
      }}
    >
      {canvasNode}
    </button>
  );
};
