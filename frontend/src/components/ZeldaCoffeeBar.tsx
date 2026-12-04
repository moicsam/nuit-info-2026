import React, { useEffect, useRef } from 'react';
import { sfx } from '../audio/sfx';
import { useGame } from '../state/GameContext';
import styles from './ZeldaCoffeeBar.module.css';

type CupState = 'full' | 'half' | 'empty';

const CUP_GRID = 14;

function drawPixelCup(ctx: CanvasRenderingContext2D, state: CupState): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CUP_GRID, CUP_GRID);

  const outline = state === 'empty' ? '#25303B' : '#05070B';
  const rim = state === 'empty' ? '#364554' : '#DCE5F2';
  const wall = state === 'empty' ? '#1A222B' : '#FBF7EE';
  const shade = state === 'empty' ? '#11161C' : '#C5BEB0';

  const px = (x: number, y: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 1, 1);
  };
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // Steam tuft above full cups
  if (state === 'full') {
    px(5, 1, '#FFE066');
    px(6, 2, '#DCE5F2');
  }

  // Dark 1px outer silhouette around cup body + handle
  rect(2, 4, 8, 8, outline);
  rect(10, 5, 3, 5, outline);
  rect(3, 12, 6, 1, outline);

  // Cup walls & handle highlight
  rect(3, 4, 6, 1, rim);
  rect(3, 5, 6, 6, wall);
  rect(4, 11, 4, 1, shade);
  // Handle hollow
  rect(10, 6, 2, 1, rim);
  px(11, 7, wall);
  rect(10, 8, 2, 1, shade);

  // Interior fill (hollow dark, half espresso left/bottom, or full + golden crema)
  if (state === 'empty') {
    rect(4, 5, 4, 5, '#090D12');
  } else if (state === 'half') {
    rect(4, 5, 4, 3, '#0B1218');
    rect(4, 8, 4, 2, '#3B1F11');
    rect(4, 7, 4, 1, '#C68642');
  } else {
    rect(4, 5, 4, 1, '#FFE066');
    rect(4, 6, 4, 1, '#C68642');
    rect(4, 7, 4, 3, '#3B1F11');
  }
}

interface CupSpriteProps {
  state: CupState;
  className: string;
}

const CupSprite: React.FC<CupSpriteProps> = ({ state, className }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawPixelCup(ctx, state);
  }, [state]);

  return (
    <canvas
      ref={ref}
      width={CUP_GRID}
      height={CUP_GRID}
      className={className}
      aria-hidden="true"
    />
  );
};

export const ZeldaCoffeeBar: React.FC = () => {
  const { coffeeEnergy, maxCoffeeEnergy, isFatigued, openCoffeeModal, sfxEnabled } =
    useGame();

  const cups: CupState[] = [];
  for (let i = 0; i < maxCoffeeEnergy; i++) {
    const remaining = coffeeEnergy - i;
    if (remaining >= 1) cups.push('full');
    else if (remaining >= 0.5) cups.push('half');
    else cups.push('empty');
  }

  return (
    <button
      type="button"
      className={styles.barDock}
      data-zelda-coffee-bar="true"
      data-coffee-energy={String(coffeeEnergy)}
      data-fatigued={isFatigued ? 'true' : 'false'}
      onClick={(e) => {
        e.currentTarget.blur();
        sfx.playBrewStart(sfxEnabled);
        openCoffeeModal();
      }}
      aria-label={`Énergie café : ${coffeeEnergy} sur ${maxCoffeeEnergy} tasses${
        isFatigued ? ' — Tux est fatigué, clique pour préparer un café' : ''
      }`}
      title={`Énergie café : ${coffeeEnergy}/${maxCoffeeEnergy} — Cliquer pour boire un café (+ indice)`}
    >
      {cups.map((state, idx) => (
        <CupSprite
          key={idx}
          state={state}
          className={`${styles.cupCanvas} ${state !== 'empty' ? styles.cupActive : ''}`}
        />
      ))}
    </button>
  );
};
