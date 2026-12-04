import React from 'react';
import { ERA_FLAGS, ERAS, HINTS_BY_ERA } from '../data/eras';
import { useGame } from '../state/GameContext';
import styles from './TerminalOverlay.module.css';

export const TerminalOverlay: React.FC = () => {
  const {
    overlay,
    openOverlay,
    activeEraId,
    hintsRevealed,
    revealNextHint,
    requestAutofillFlag,
  } = useGame();

  if (overlay === 'none') return null;

  const eraId = activeEraId ?? 'stuxnet-2010';
  const meta = ERAS.find((e) => e.id === eraId) ?? ERAS[0];
  const hints = HINTS_BY_ERA[eraId];
  const flag = ERA_FLAGS[eraId];

  const activeHints = hints.slice(0, Math.max(1, hintsRevealed));
  const currentStep = Math.max(1, hintsRevealed);

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`Indice ${meta.codeName} ${meta.year}`}
    >
      <div className={styles.inner}>
        <div className={styles.kicker}>
          {meta.year} // {meta.codeName} // INDICE {currentStep} SUR 3
        </div>
        <h2 className={styles.title}>BESOIN D&apos;UN CAP ?</h2>

        {activeHints.map((hint, idx) => (
          <div key={hint.title} className={styles.hintCard}>
            <div className={styles.hintStep}>0{idx + 1}</div>
            <p className={styles.hintBody}>{hint.text}</p>
          </div>
        ))}

        <div className={styles.actions}>
          {hintsRevealed < 3 && (
            <button
              type="button"
              onClick={revealNextHint}
              className={styles.primaryBtn}
            >
              {hintsRevealed === 0 ? 'VOIR INDICE 01' : `INDICE SUIVANT (${hintsRevealed + 1}/3)`}
            </button>
          )}

          {hintsRevealed >= 3 && (
            <button
              type="button"
              onClick={() => requestAutofillFlag(flag, meta.screen)}
              className={styles.primaryBtn}
            >
              INJECTER LE FLAG
            </button>
          )}

          <button
            type="button"
            onClick={() => openOverlay('none')}
            className={styles.ghostBtn}
          >
            [ESC] FERMER
          </button>
        </div>
      </div>
    </div>
  );
};
