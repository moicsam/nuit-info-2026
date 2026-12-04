import React from 'react';
import { useGame } from '../state/GameContext';
import styles from './TtyCommandBar.module.css';

export const TtyCommandBar: React.FC = () => {
  const { screen, sfxEnabled, goToScreen, openOverlay, toggleSfx, replayIntro, resetRun } =
    useGame();

  return (
    <div className={styles.cornerDock} aria-label="Contrôles discrets">
      <div className={styles.group}>
        {screen !== 'roulette' && screen !== 'intro' && (
          <button
            type="button"
            onClick={() => goToScreen('roulette')}
            className={styles.whisperBtn}
          >
            ← ROULETTE
          </button>
        )}
      </div>

      <div className={styles.group}>
        {screen !== 'roulette' && screen !== 'intro' && (
          <button
            type="button"
            onClick={() => openOverlay('hint')}
            className={styles.whisperBtn}
          >
            INDICE
          </button>
        )}
        <button type="button" onClick={replayIntro} className={styles.whisperBtn}>
          INTRO
        </button>
        <button type="button" onClick={toggleSfx} className={styles.whisperBtn}>
          SON : {sfxEnabled ? 'ON' : 'OFF'}
        </button>
        <button type="button" onClick={resetRun} className={styles.whisperBtn}>
          REJOUER
        </button>
      </div>
    </div>
  );
};
