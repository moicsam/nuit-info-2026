import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ERAS, type EraMeta } from '../data/eras';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import styles from './RouletteScreen.module.css';

export const RouletteScreen: React.FC = () => {
  const {
    roulettePhase,
    setRoulettePhase,
    solvedEras,
    isEraSolved,
    allErasSolved,
    sfxEnabled,
    goToScreen,
    playOutro,
    setTuxBaseMood,
  } = useGame();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const jumpTimerRef = useRef<number | null>(null);

  const [isSpinning, setIsSpinning] = useState(false);
  const [lockedEra, setLockedEra] = useState<EraMeta | null>(null);

  const wheelEras = useMemo(() => {
    const remaining = ERAS.filter((e) => !solvedEras.includes(e.id));
    return remaining.length > 0 ? remaining : ERAS;
  }, [solvedEras]);

  const drawWheel = useCallback(
    (angle: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = 220;
      const cx = size / 2;
      const cy = size / 2;
      const r = 96;

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, size, size);

      // Matte outer ring
      ctx.fillStyle = '#111318';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
      ctx.fill();

      // Pixelated mechanical ticks
      for (let i = 0; i < 24; i++) {
        const a = angle + (i / 24) * Math.PI * 2;
        const nx = Math.round(cx + Math.cos(a) * (r + 4));
        const ny = Math.round(cy + Math.sin(a) * (r + 4));
        ctx.fillStyle = i % 3 === 0 ? '#FFB000' : '#2E3138';
        ctx.fillRect(nx - 1, ny - 1, 3, 3);
      }

      const count = wheelEras.length;
      const arc = (Math.PI * 2) / count;

      wheelEras.forEach((era, idx) => {
        const start = angle - Math.PI / 2 + idx * arc;
        const end = start + arc;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, end);
        ctx.closePath();
        ctx.fillStyle = era.sliceBg;
        ctx.fill();

        ctx.strokeStyle = '#07080A';
        ctx.lineWidth = 2;
        ctx.stroke();

        const mid = start + arc / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(mid + Math.PI / 2);

        ctx.fillStyle = era.accent;
        ctx.font = '700 11px "Plus Jakarta Sans", -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(era.year), 0, -r * 0.72);

        ctx.fillStyle = '#F4EFE3';
        ctx.font = '700 9px "Plus Jakarta Sans", -apple-system, sans-serif';
        ctx.fillText(era.codeName, 0, -r * 0.52);
        ctx.restore();
      });

      // Square pixel center hub
      ctx.fillStyle = '#07080A';
      ctx.fillRect(cx - 19, cy - 19, 38, 38);
      ctx.fillStyle = '#FFB000';
      ctx.fillRect(cx - 17, cy - 17, 34, 2);
      ctx.fillRect(cx - 17, cy + 15, 34, 2);
      ctx.fillRect(cx - 17, cy - 17, 2, 34);
      ctx.fillRect(cx + 15, cy - 17, 2, 34);

      ctx.fillStyle = '#FFB000';
      ctx.font = '800 12px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${count}X`, cx, cy + 1);
    },
    [wheelEras]
  );

  useEffect(() => {
    if (roulettePhase === 'wheel') {
      drawWheel(angleRef.current);
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          drawWheel(angleRef.current);
        });
      }
    }
  }, [drawWheel, roulettePhase]);

  // Sync global FloatingTux mood on Roulette screen
  useEffect(() => {
    if (roulettePhase === 'title') {
      setTuxBaseMood(allErasSolved ? 'happy' : 'idle');
      return;
    }
    if (isSpinning) {
      setTuxBaseMood('jumping');
    } else if (lockedEra || allErasSolved) {
      setTuxBaseMood('happy');
    } else {
      setTuxBaseMood('idle');
    }
  }, [allErasSolved, isSpinning, lockedEra, roulettePhase, setTuxBaseMood]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
    };
  }, []);

  const spinWheel = useCallback(() => {
    if (isSpinning) return;
    if (jumpTimerRef.current) {
      clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }

    setIsSpinning(true);
    setLockedEra(null);

    const chosenIdx = Math.floor(Math.random() * wheelEras.length);
    const chosen = wheelEras[chosenIdx];

    const count = wheelEras.length;
    const arc = (Math.PI * 2) / count;
    const twoPi = Math.PI * 2;
    const desiredBase = -(chosenIdx + 0.5) * arc;
    const startAngle = angleRef.current;
    const normCurrent = ((startAngle % twoPi) + twoPi) % twoPi;
    const normDesired = ((desiredBase % twoPi) + twoPi) % twoPi;
    let delta = normDesired - normCurrent;
    if (delta <= 0) delta += twoPi;
    const targetAngle = startAngle + 4 * twoPi + delta;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 120 : 1750;
    const startTime = performance.now();
    let lastStep = -1;

    const frame = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startAngle + (targetAngle - startAngle) * eased;
      angleRef.current = next;
      drawWheel(next);

      const step = Math.floor(next / (arc / 2));
      if (step !== lastStep) {
        lastStep = step;
        if (!reduced) sfx.playTick(sfxEnabled);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        setIsSpinning(false);
        setLockedEra(chosen);
        sfx.playHappy(sfxEnabled);
        jumpTimerRef.current = window.setTimeout(() => {
          goToScreen(chosen.screen);
        }, 750);
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(frame);
  }, [drawWheel, goToScreen, isSpinning, sfxEnabled, wheelEras]);

  // Keyboard flow: Space / Enter advances Cold Open or spins wheel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON')) {
        return;
      }
      e.preventDefault();
      if (roulettePhase === 'title') {
        sfx.playTick(sfxEnabled);
        setRoulettePhase('wheel');
      } else {
        spinWheel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roulettePhase, setRoulettePhase, sfxEnabled, spinWheel]);

  return (
    <section
      className={styles.screen}
      aria-labelledby="chrono-title"
      data-screen="roulette"
    >
      <div className={styles.watermark} aria-hidden="true">
        2048
      </div>

      {roulettePhase === 'title' ? (
        <div className={`${styles.titleStage} title-slam`}>
          <div className={styles.titleKicker}>LA NUIT DE L&apos;INFO 2026</div>
          <h1 id="chrono-title" className={styles.megaTitle}>
            MUSÉE DU FUTUR
          </h1>
          <p className={styles.subtitle}>UN SAUT ENTRE 2006 ET 2048.</p>
          <button
            type="button"
            onClick={() => {
              sfx.playTick(sfxEnabled);
              setRoulettePhase('wheel');
            }}
            className={styles.amberBtn}
          >
            COMMENCER
          </button>
        </div>
      ) : (
        <div className={`${styles.wheelStage} title-slam`}>
          <h1 id="chrono-title" className="sr-only">
            Roulette Temporelle
          </h1>
          <div className={styles.wheelPointer} aria-hidden="true">
            ▼
          </div>
          <canvas
            ref={canvasRef}
            width={220}
            height={220}
            className={styles.wheelCanvas}
            aria-label="Roulette temporelle pixelisée"
          />

          <div className={styles.tuxPromptRow}>
            <div className={styles.wheelStatus}>
              {isSpinning
                ? 'TIRAGE EN COURS...'
                : lockedEra
                  ? `${lockedEra.year} · ${lockedEra.codeName}`
                  : allErasSolved
                    ? 'RETOUR EN 2026 · 5/5 REFERMÉES'
                    : solvedEras.length > 0
                      ? `${solvedEras.length}/5 FAILLES REFERMÉES`
                      : 'TOURNE LA ROUE.'}
            </div>
            <div className={styles.wheelSub}>
              {lockedEra
                ? `Ouverture de la faille ${lockedEra.year}...`
                : allErasSolved
                  ? 'Ligne temporelle stabilisée. Tu peux rejouer n’importe quelle époque.'
                  : 'Appuie sur Espace, clique Lancer, ou choisis une époque ci-dessous.'}
            </div>
          </div>

          <div className={styles.wheelActions}>
            <button
              type="button"
              disabled={isSpinning}
              onClick={spinWheel}
              className={styles.amberBtn}
            >
              {isSpinning ? 'ROTATION...' : 'LANCER'}
            </button>

            {allErasSolved && (
              <button
                type="button"
                disabled={isSpinning}
                onClick={playOutro}
                className={styles.ghostAction}
              >
                REVOIR LA FIN
              </button>
            )}
          </div>

          <div className={styles.eraDock} aria-label="Accès direct aux époques">
            {ERAS.map((era) => {
              const solved = isEraSolved(era.id);
              return (
                <button
                  key={era.id}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    sfx.playTick(sfxEnabled);
                    goToScreen(era.screen);
                  }}
                  className={`${styles.eraBtn} ${solved ? styles.eraBtnSolved : ''}`}
                  style={{ ['--era-accent' as string]: era.accent }}
                >
                  <span className={styles.eraYear}>{era.year}</span>
                  <span className={styles.eraName}>{era.codeName}</span>
                  <span className={styles.eraState}>{solved ? 'OK' : 'OUVRIR'}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
