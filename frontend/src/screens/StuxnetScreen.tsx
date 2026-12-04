import React, { useEffect, useRef, useState } from 'react';
import { STUXNET_FILES, STUXNET_FLAG } from '../data/eras';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { isAdvanceKey } from '../utils/keys';
import styles from './StuxnetScreen.module.css';

const TUX_WHISPERS: Record<string, string> = {
  'README_ARCHIVE.txt': 'Ouvre usb_propagator.c.',
  'usb_propagator.c': 'Il appelle killswitch_guard.c.',
  's7_controller.c': '1410 Hz... beaucoup trop rapide.',
  'killswitch_guard.c': 'Le flag est là. Clique sur la ligne jaune.',
};

export const StuxnetScreen: React.FC = () => {
  const {
    stuxnetPhase,
    setStuxnetPhase,
    stuxnetSolved,
    activeFileName,
    setActiveFileName,
    solveStuxnet,
    goToScreen,
    autofillFlag,
    clearAutofillFlag,
    sfxEnabled,
    setTuxBaseMood,
    pulseTuxMood,
    clearTuxPulse,
    drainCoffeeEnergy,
  } = useGame();

  const [flagValue, setFlagValue] = useState(stuxnetSolved ? STUXNET_FLAG : '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [victoryJump, setVictoryJump] = useState(false);
  const [rpm, setRpm] = useState(1410);

  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  // Jitter frequency while infected
  useEffect(() => {
    if (stuxnetSolved) {
      setRpm(1064);
      return;
    }
    const id = window.setInterval(() => {
      setRpm(1406 + Math.floor(Math.random() * 11));
    }, 380);
    return () => window.clearInterval(id);
  }, [stuxnetSolved]);

  // Gentle celebratory cadence on Victory Card: happy -> periodic jump -> happy
  useEffect(() => {
    if (stuxnetPhase !== 'victory') {
      setVictoryJump(false);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setVictoryJump(false);
      return;
    }

    let jumpResetTimer: number | null = null;
    const interval = window.setInterval(() => {
      setVictoryJump(true);
      jumpResetTimer = window.setTimeout(() => {
        setVictoryJump(false);
      }, 1000);
    }, 3800);

    return () => {
      window.clearInterval(interval);
      if (jumpResetTimer !== null) window.clearTimeout(jumpResetTimer);
    };
  }, [stuxnetPhase]);

  const activeFile =
    STUXNET_FILES.find((f) => f.name === activeFileName) ?? STUXNET_FILES[0];

  // Sync global FloatingTux base mood across all 4 Stuxnet beats
  useEffect(() => {
    if (stuxnetPhase === 'chapter' || stuxnetPhase === 'briefing') {
      setTuxBaseMood(stuxnetSolved ? 'happy' : 'sad');
    } else if (stuxnetPhase === 'hunt') {
      setTuxBaseMood(
        stuxnetSolved ? 'happy' : activeFile.name === 's7_controller.c' ? 'sad' : 'idle'
      );
    } else {
      setTuxBaseMood(victoryJump ? 'jumping' : 'happy');
    }
  }, [activeFile.name, setTuxBaseMood, stuxnetPhase, stuxnetSolved, victoryJump]);

  // Keyboard shortcut on Chapter / Briefing / Victory
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isConfirmKey = e.code === 'Space' || e.code === 'Enter';
      const dialogPhase = stuxnetPhase === 'chapter' || stuxnetPhase === 'briefing';
      if (dialogPhase ? !isAdvanceKey(e) : !isConfirmKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON')) {
        return;
      }
      if (stuxnetPhase === 'chapter') {
        e.preventDefault();
        setStuxnetPhase('briefing');
      } else if (stuxnetPhase === 'briefing') {
        e.preventDefault();
        setStuxnetPhase('hunt');
      } else if (stuxnetPhase === 'victory') {
        e.preventDefault();
        goToScreen('roulette');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToScreen, setStuxnetPhase, stuxnetPhase]);

  // Autofill from Hint overlay
  useEffect(() => {
    if (autofillFlag) {
      setFlagValue(autofillFlag);
      clearAutofillFlag();
    }
  }, [autofillFlag, clearAutofillFlag]);

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = flagValue.trim().toUpperCase();
    if (cleaned === STUXNET_FLAG) {
      setErrorMsg(null);
      clearTuxPulse();
      solveStuxnet();
    } else {
      sfx.playSad(sfxEnabled);
      drainCoffeeEnergy(1.5);
      pulseTuxMood('sad', 1200);
      setErrorMsg('SIGNAL REJETÉ');
      setShake(true);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShake(false), 180);
    }
  };

  // Guided next-file nudge
  const suggestedNextFile =
    activeFileName === 'README_ARCHIVE.txt'
      ? 'usb_propagator.c'
      : activeFileName === 'usb_propagator.c'
        ? 'killswitch_guard.c'
        : null;

  return (
    <section
      className={styles.screen}
      aria-labelledby="stuxnet-heading"
      data-screen="stuxnet"
    >
      <div className={styles.ghostYear} aria-hidden="true">
        {stuxnetPhase === 'victory' ? '1064' : '2010'}
      </div>

      {stuxnetPhase === 'hunt' && (
        <div
          className={`${styles.loneFreq} ${stuxnetSolved ? styles.freqSafe : styles.freqDrift}`}
          aria-live="polite"
        >
          {rpm} Hz
        </div>
      )}

      {stuxnetPhase === 'chapter' && (
        <div
          className={`${styles.titleCard} title-slam`}
          onClick={() => setStuxnetPhase('briefing')}
        >
          <div className={styles.chapterTag}>2010</div>
          <h1 id="stuxnet-heading" className={styles.chapterTitle}>
            STUXNET
          </h1>
          <p className={styles.chapterSub}>LE VER INDUSTRIEL</p>
          <button
            type="button"
            onClick={() => setStuxnetPhase('briefing')}
            className={styles.skipHint}
          >
            [ APPUIE SUR UNE TOUCHE ]
          </button>
        </div>
      )}

      {stuxnetPhase === 'briefing' && (
        <div className={`${styles.briefing} title-slam`}>
          <h1 id="stuxnet-heading" className={styles.briefHeadline}>
            LES TURBINES S&apos;EMBALLENT.
          </h1>
          <p className={styles.briefLine}>
            1410 Hz. Trouve le kill-switch caché dans les sources.
          </p>
          <button
            type="button"
            onClick={() => setStuxnetPhase('hunt')}
            className={styles.greenBtn}
          >
            OUVRIR L&apos;ARCHIVE
          </button>
        </div>
      )}

      {stuxnetPhase === 'hunt' && (
        <div className={`${styles.huntLayout} title-slam`}>
          <h1 id="stuxnet-heading" className="sr-only">
            Archive source Stuxnet 2010
          </h1>

          <aside className={styles.leftGuide} aria-label="Fichiers">
            <ul className={styles.fileList}>
              {STUXNET_FILES.map((file) => {
                const selected = file.name === activeFile.name;
                const isSuggested = file.name === suggestedNextFile;
                return (
                  <li key={file.name}>
                    <button
                      type="button"
                      onClick={() => setActiveFileName(file.name)}
                      className={`${styles.fileBtn} ${
                        selected ? styles.fileBtnActive : ''
                      }`}
                    >
                      <span>{file.name}</span>
                      {isSuggested && (
                        <span className={styles.nudgeArrow} aria-hidden="true">
                          ←
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className={styles.tuxWhisper}>
              <div className={styles.whisperText}>
                {stuxnetSolved
                  ? 'Kill-switch actif.'
                  : TUX_WHISPERS[activeFile.name] ?? 'Cherche le flag.'}
              </div>
            </div>
          </aside>

          <div className={styles.rightCode}>
            <div className={styles.codeBlock} tabIndex={0}>
              {activeFile.content.map((line, idx) => {
                const trimmed = line.trim();
                const isComment =
                  trimmed.startsWith('/*') ||
                  trimmed.startsWith('//') ||
                  trimmed.startsWith('*');
                const hasFlag = line.includes(STUXNET_FLAG);

                return (
                  <div key={`${activeFile.name}-${idx}`} className={styles.codeLine}>
                    <span className={styles.lineNum}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {hasFlag ? (
                      <button
                        type="button"
                        onClick={() => {
                          sfx.playHappy(sfxEnabled);
                          setFlagValue(STUXNET_FLAG);
                          setErrorMsg(null);
                          pulseTuxMood('jumping', 1000, 'happy', 1800);
                        }}
                        className={styles.clickableFlagLine}
                        title="Cliquer pour copier dans la console"
                      >
                        {line}
                      </button>
                    ) : (
                      <span className={isComment ? styles.lineComment : undefined}>
                        {line || ' '}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <form
              className={`${styles.cliForm} ${shake ? 'is-shaking' : ''}`}
              onSubmit={handleFlagSubmit}
              noValidate
            >
              <span className={styles.cliAngle} aria-hidden="true">
                &gt;
              </span>
              <label htmlFor="stuxnet-flag-input" className="sr-only">
                Flag de neutralisation
              </label>
              <input
                id="stuxnet-flag-input"
                type="text"
                value={flagValue}
                onChange={(e) => setFlagValue(e.target.value)}
                placeholder="FLAG{...}"
                className={styles.flagInput}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className={styles.execBtn}>
                NEUTRALISER
              </button>
            </form>

            {errorMsg && (
              <div className={styles.errorLine} role="status" aria-live="polite">
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {stuxnetPhase === 'victory' && (
        <div className={`${styles.titleCard} title-slam`}>
          <div className={styles.chapterTag}>
            2010 // TERMINÉ
          </div>
          <h1 id="stuxnet-heading" className={styles.chapterTitle}>
            NEUTRALISÉ
          </h1>
          <p className={styles.chapterSub}>TURBINES STABILISÉES À 1064 HZ.</p>
          <div className={styles.victoryActions}>
            <button
              type="button"
              onClick={() => goToScreen('roulette')}
              className={styles.greenBtn}
            >
              CONTINUER
            </button>
            <button
              type="button"
              onClick={() => setStuxnetPhase('hunt')}
              className={styles.ghostBtn}
            >
              VOIR LE CODE
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
