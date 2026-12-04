import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { useGame } from '../state/GameContext';
import {
  ESPRESSO_GRID_SIZE,
  FATIGUED_COFFEE_WORDS,
  FUNNY_COFFEE_WORDS,
  renderEspressoFrame,
} from './espressoRenderer';
import styles from './FloatingEspressoMachine.module.css';

function getMachineSize(): number {
  if (typeof window === 'undefined') return 192;
  return window.innerWidth <= 900 ? 96 : 192;
}

export const FloatingEspressoMachine: React.FC = () => {
  const { openCoffeeModal, sfxEnabled, isFatigued } = useGame();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef(0);

  const [size, setSize] = useState<number>(() => getMachineSize());
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const onResize = () => {
      setSize(getMachineSize());
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Rotate funny coffee words normally, or urgent hint prompts when fatigued
  useEffect(() => {
    setWordIndex(0);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const list = isFatigued ? FATIGUED_COFFEE_WORDS : FUNNY_COFFEE_WORDS;
    const delayMs = isFatigued ? 2200 : 2600;
    const timer = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % list.length);
    }, delayMs);
    return () => window.clearInterval(timer);
  }, [isFatigued]);

  // Continuous 10 FPS ambient or 15 FPS Tom & Jerry 'crazy' cartoon animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const mode = isFatigued ? 'crazy' : 'ambient';
    const stepMs = isFatigued ? 65 : 100;

    renderEspressoFrame(ctx, {
      frame: frameRef.current,
      mode,
      drink: 'espresso',
      progress: 48,
      reducedMotion,
    });

    if (reducedMotion) return;

    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      if (now - lastTick >= stepMs) {
        lastTick = now;
        frameRef.current = (frameRef.current + 1) % 24;
        renderEspressoFrame(ctx, {
          frame: frameRef.current,
          mode,
          drink: 'espresso',
          progress: 48,
          reducedMotion: false,
        });
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isFatigued]);

  const handleOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    sfx.playBrewStart(sfxEnabled);
    openCoffeeModal();
  };

  const activeWords = isFatigued ? FATIGUED_COFFEE_WORDS : FUNNY_COFFEE_WORDS;
  const activeText = activeWords[wordIndex % activeWords.length];

  return (
    <div className={styles.cornerDock} data-espresso-dock="true">
      <div
        className={`${styles.dialogueCloud} ${
          isFatigued ? styles.dialogueCloudCrazy : ''
        }`}
        data-espresso-cloud="true"
        aria-live="off"
      >
        {activeText}
      </div>
      <button
        type="button"
        className={styles.machineBtn}
        data-espresso-machine="true"
        data-espresso-mode={isFatigued ? 'crazy' : 'ambient'}
        onClick={handleOpen}
        aria-label="Machine Litha Espresso — cliquer pour faire couler un café et obtenir un indice"
        title="Litha Espresso — Cliquer pour préparer un café (+ indice)"
      >
        <canvas
          ref={canvasRef}
          width={ESPRESSO_GRID_SIZE}
          height={ESPRESSO_GRID_SIZE}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            imageRendering: 'pixelated',
            display: 'block',
          }}
          aria-hidden="true"
        />
      </button>
    </div>
  );
};
