import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { useGame } from '../state/GameContext';
import { PixelTux } from './PixelTux';
import styles from './FloatingTux.module.css';

interface Offset {
  x: number;
  y: number;
}

const VIEWPORT_MARGIN = 8;
const DRAG_THRESHOLD_PX = 6;
const DESKTOP_SIZE = 240;
const MOBILE_SIZE = 96;

function getResponsiveSize(): number {
  if (typeof window === 'undefined') return DESKTOP_SIZE;
  return window.innerWidth <= 900 ? MOBILE_SIZE : DESKTOP_SIZE;
}

function clampDelta(
  originX: number,
  originY: number,
  dx: number,
  dy: number,
  anchorRect: { left: number; top: number },
  size: number
): Offset {
  if (typeof window === 'undefined') return { x: originX + dx, y: originY + dy };
  const targetLeft = anchorRect.left + originX + dx;
  const targetTop = anchorRect.top + originY + dy;
  const clampedLeft = Math.min(
    Math.max(VIEWPORT_MARGIN, targetLeft),
    Math.max(VIEWPORT_MARGIN, window.innerWidth - size - VIEWPORT_MARGIN)
  );
  const clampedTop = Math.min(
    Math.max(VIEWPORT_MARGIN, targetTop),
    Math.max(VIEWPORT_MARGIN, window.innerHeight - size - VIEWPORT_MARGIN)
  );
  return {
    x: clampedLeft - anchorRect.left,
    y: clampedTop - anchorRect.top,
  };
}

export const FloatingTux: React.FC = () => {
  const { tuxMood, pulseTuxMood, sfxEnabled, activeEraYear } = useGame();

  const handleRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<number>(() => getResponsiveSize());
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    anchorLeft: number;
    anchorTop: number;
    hasMoved: boolean;
  }>({
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    originX: 0,
    originY: 0,
    anchorLeft: 0,
    anchorTop: 0,
    hasMoved: false,
  });

  useEffect(() => {
    const onResize = () => {
      setSize(getResponsiveSize());
      setOffset({ x: 0, y: 0 });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const triggerClickJump = useCallback(() => {
    sfx.playJump(sfxEnabled);
    pulseTuxMood('jumping', 1000);
  }, [pulseTuxMood, sfxEnabled]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: offset.x,
      originY: offset.y,
      anchorLeft: rect.left - offset.x,
      anchorTop: rect.top - offset.y,
      hasMoved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    if (!drag.hasMoved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      drag.hasMoved = true;
      setIsDragging(true);
    }

    if (drag.hasMoved) {
      setOffset(
        clampDelta(
          drag.originX,
          drag.originY,
          dx,
          dy,
          { left: drag.anchorLeft, top: drag.anchorTop },
          size
        )
      );
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const moved = drag.hasMoved;
    dragRef.current.pointerId = null;
    dragRef.current.hasMoved = false;
    setIsDragging(false);
    if (e.pointerType === 'mouse' || e.pointerType === 'touch') {
      e.currentTarget.blur();
    }

    if (moved) {
      sfx.playHappy(sfxEnabled);
      pulseTuxMood('happy', 650);
    } else {
      triggerClickJump();
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setOffset({ x: 0, y: 0 });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = handleRef.current;
    const rect = el?.getBoundingClientRect();
    const anchor = rect
      ? { left: rect.left - offset.x, top: rect.top - offset.y }
      : { left: 28, top: 440 };
    const step = 24;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setOffset((o) => clampDelta(o.x, o.y, -step, 0, anchor, size));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setOffset((o) => clampDelta(o.x, o.y, step, 0, anchor, size));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOffset((o) => clampDelta(o.x, o.y, 0, -step, anchor, size));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOffset((o) => clampDelta(o.x, o.y, 0, step, anchor, size));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      triggerClickJump();
    }
  };

  const effectiveMood = isDragging ? 'jumping' : tuxMood;

  return (
    <div
      ref={handleRef}
      role="button"
      tabIndex={0}
      className={styles.floatingTux}
      data-tux-floating="true"
      data-tux-mood={effectiveMood}
      data-tux-dragging={isDragging ? 'true' : 'false'}
      aria-label="Tux pixelisé — cliquer pour sauter, glisser pour déplacer, double-cliquer pour recentrer"
      title="Glisser pour déplacer · Double-cliquer pour ranger · Cliquer pour sauter"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
    >
      <PixelTux era={activeEraYear} mood={effectiveMood} size={size} interactive={false} />
    </div>
  );
};
