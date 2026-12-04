import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { useGame, type CoffeeHintReveal } from '../state/GameContext';
import {
  DRINK_PRESETS,
  ESPRESSO_GRID_SIZE,
  FUNNY_COFFEE_WORDS,
  renderEspressoFrame,
  type DrinkType,
} from './espressoRenderer';
import styles from './EspressoModal.module.css';

const DRINK_ORDER: DrinkType[] = ['espresso', 'lungo', 'cappuccino'];

export const EspressoModal: React.FC = () => {
  const {
    coffeeModalOpen,
    closeCoffeeModal,
    drinkCoffeeAndRevealHint,
    caffeineCups,
    sfxEnabled,
    requestAutofillFlag,
  } = useGame();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef(0);
  const readyChimedRef = useRef(false);

  const [drink, setDrink] = useState<DrinkType>('espresso');
  const [indeterminate, setIndeterminate] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [phase, setPhase] = useState<'brewing' | 'ready'>('brewing');
  const [wordIdx, setWordIdx] = useState(0);
  const [servedHint, setServedHint] = useState<CoffeeHintReveal | null>(null);

  const startBrew = useCallback(
    (nextIndet: boolean) => {
      readyChimedRef.current = false;
      setServedHint(null);
      setPhase('brewing');
      setProgress(nextIndet ? 0 : 4);
      setWordIdx(Math.floor(Math.random() * FUNNY_COFFEE_WORDS.length));
      sfx.playBrewStart(sfxEnabled);
    },
    [sfxEnabled]
  );

  // Reset and start a fresh brew every time modal opens
  useEffect(() => {
    if (!coffeeModalOpen) return;
    startBrew(indeterminate);
    // Only run on open transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coffeeModalOpen]);

  // Determinate 0 -> 100% progress timer
  useEffect(() => {
    if (!coffeeModalOpen || phase !== 'brewing' || indeterminate) return;

    const preset = DRINK_PRESETS[drink];
    const startTime = performance.now();
    const id = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / preset.brewMs) * 100));
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        setPhase('ready');
        if (!readyChimedRef.current) {
          readyChimedRef.current = true;
          sfx.playCoffeeReady(sfxEnabled);
        }
      }
    }, 60);

    return () => window.clearInterval(id);
  }, [coffeeModalOpen, drink, indeterminate, phase, sfxEnabled]);

  // Rotate humorous coffee words during brew
  useEffect(() => {
    if (!coffeeModalOpen || phase !== 'brewing') return;
    const id = window.setInterval(() => {
      setWordIdx((prev) => (prev + 1) % FUNNY_COFFEE_WORDS.length);
    }, 850);
    return () => window.clearInterval(id);
  }, [coffeeModalOpen, phase]);

  // Render animated 48x48 pixel espresso machine inside modal
  useEffect(() => {
    if (!coffeeModalOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const drawCurrent = () => {
      renderEspressoFrame(ctx, {
        frame: frameRef.current,
        mode: phase === 'ready' ? 'ready' : 'brewing',
        drink,
        progress: phase === 'ready' ? 100 : indeterminate ? null : progress,
        reducedMotion,
      });
    };

    drawCurrent();
    if (reducedMotion) return;

    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      if (now - lastTick >= 90) {
        lastTick = now;
        frameRef.current = (frameRef.current + 1) % 24;
        drawCurrent();
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [coffeeModalOpen, drink, indeterminate, phase, progress]);

  if (!coffeeModalOpen) return null;

  const preset = DRINK_PRESETS[drink];

  const handleDrinkChange = (next: DrinkType) => {
    setDrink(next);
    startBrew(indeterminate);
  };

  const handleModeToggle = () => {
    const nextIndet = !indeterminate;
    setIndeterminate(nextIndet);
    startBrew(nextIndet);
  };

  const handleFinishIndeterminate = () => {
    setProgress(100);
    setPhase('ready');
    sfx.playCoffeeReady(sfxEnabled);
  };

  const handleServeToTux = () => {
    const hint = drinkCoffeeAndRevealHint(drink);
    setServedHint(hint);
  };

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="litha-modal-title"
      data-espresso-modal="true"
    >
      <div className={styles.inner}>
        <div className={styles.kicker}>
          LITHA ESPRESSO · MADE WITH RESPECT
          {caffeineCups > 0 ? ` · ${caffeineCups} CAFÉ(S)` : ''}
        </div>
        <h2 id="litha-modal-title" className={styles.title}>
          {phase === 'ready'
            ? servedHint
              ? 'TUX EST CAFÉINÉ !'
              : `${preset.label} PRÊT`
            : 'EXTRACTION EN COURS'}
        </h2>

        <div className={styles.drinkRow} role="group" aria-label="Choix de boisson">
          {DRINK_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => handleDrinkChange(id)}
              className={`${styles.drinkTab} ${
                drink === id ? styles.drinkTabActive : ''
              }`}
            >
              {DRINK_PRESETS[id].label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleModeToggle}
            className={styles.drinkTab}
          >
            {indeterminate ? 'MODE : INDÉTERMINÉ' : 'MODE : 0–100%'}
          </button>
        </div>

        <div className={styles.stage}>
          <canvas
            ref={canvasRef}
            width={ESPRESSO_GRID_SIZE}
            height={ESPRESSO_GRID_SIZE}
            className={styles.brewCanvas}
            aria-label={`Machine Litha Espresso (${preset.label})`}
          />
          <div className={styles.brewWord} aria-live="polite">
            {phase === 'ready'
              ? servedHint
                ? 'Énergie café restaurée · Hyper-vigilance et indice débloqués !'
                : 'Crema parfaite. Prêt à servir à Tux.'
              : FUNNY_COFFEE_WORDS[wordIdx]}
          </div>
        </div>

        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={indeterminate && phase !== 'ready' ? undefined : progress}
        >
          {indeterminate && phase !== 'ready' ? (
            <div className={styles.progressIndeterminate} />
          ) : (
            <div
              className={styles.progressFill}
              style={{ width: `${phase === 'ready' ? 100 : progress}%` }}
            />
          )}
        </div>
        <div className={styles.progressLabel}>
          {phase === 'ready'
            ? '100% — EXTRACTION TERMINÉE'
            : indeterminate
              ? 'INFUSION CONTINUE...'
              : `${progress}% — 9 BARS`}
        </div>

        {servedHint && (
          <div className={styles.hintPanel} data-coffee-hint="true">
            <div className={styles.hintTitle}>{servedHint.title}</div>
            <p className={styles.hintBody}>{servedHint.body}</p>
          </div>
        )}

        <div className={styles.actions}>
          {phase === 'brewing' && indeterminate && (
            <button
              type="button"
              onClick={handleFinishIndeterminate}
              className={styles.lithaBtn}
            >
              TERMINER L&apos;INFUSION
            </button>
          )}

          {phase === 'ready' && !servedHint && (
            <button
              type="button"
              onClick={handleServeToTux}
              className={styles.serveBtn}
            >
              SERVIR À TUX (+ INDICE &amp; ÉNERGIE)
            </button>
          )}

          {servedHint?.canAutofillFlag && servedHint.flagToAutofill && (
            <button
              type="button"
              onClick={() =>
                requestAutofillFlag(
                  servedHint.flagToAutofill!,
                  servedHint.targetScreen
                )
              }
              className={styles.serveBtn}
            >
              COPIER LE FLAG
            </button>
          )}

          {phase === 'ready' && (
            <button
              type="button"
              onClick={() => startBrew(indeterminate)}
              className={styles.lithaBtn}
            >
              REFAIRE UN CAFÉ
            </button>
          )}

          <button
            type="button"
            onClick={closeCoffeeModal}
            className={styles.ghostBtn}
          >
            FERMER (ESC)
          </button>
        </div>
      </div>
    </div>
  );
};
