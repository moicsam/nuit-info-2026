import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { isAdvanceKey } from '../utils/keys';
import {
  WANNACRY_CIPHER_BYTES,
  WANNACRY_FLAG,
  WANNACRY_XOR_KEY,
} from '../data/eras';
import { useGame } from '../state/GameContext';
import styles from './EraScreen.module.css';

type Phase = 'chapter' | 'briefing' | 'play' | 'victory';

const THEME_VARS = {
  '--era-bg': '#0c0507',
  '--era-surface': '#160a0e',
  '--era-surface-alt': '#221017',
  '--era-accent': '#FF3B5C',
  '--era-accent-hover': '#FF758F',
  '--era-muted': '#B58994',
  '--era-dim': '#6E4550',
  '--era-text': '#FAF0F2',
  '--era-on-accent': '#090305',
} as React.CSSProperties;

function formatHexByte(b: number): string {
  return `0x${(b & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
}

function parseXorKey(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const hexMatch = /^0x([0-9a-f]{1,2})$/i.exec(trimmed);
  if (hexMatch) return parseInt(hexMatch[1], 16) & 0xff;
  if (/^\d{1,3}$/.test(trimmed)) {
    const val = parseInt(trimmed, 10);
    if (val >= 0 && val <= 255) return val;
  }
  if (trimmed.length === 1) return trimmed.charCodeAt(0) & 0xff;
  return null;
}

export const WannaCryScreen: React.FC = () => {
  const {
    isEraSolved,
    solveEra,
    goToScreen,
    autofillFlag,
    clearAutofillFlag,
    sfxEnabled,
    setTuxBaseMood,
    pulseTuxMood,
    clearTuxPulse,
    drainCoffeeEnergy,
  } = useGame();

  const solved = isEraSolved('wannacry-2017');
  const [phase, setPhase] = useState<Phase>(() => (solved ? 'play' : 'chapter'));
  const [xorKey, setXorKey] = useState<number>(() => (solved ? WANNACRY_XOR_KEY : 0));
  const [keyDraft, setKeyDraft] = useState<string>(() =>
    formatHexByte(solved ? WANNACRY_XOR_KEY : 0)
  );
  const [flagValue, setFlagValue] = useState<string>(() => (solved ? WANNACRY_FLAG : ''));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const shakeTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase === 'chapter' || phase === 'briefing') {
      setTuxBaseMood(solved ? 'happy' : 'sad');
    } else if (phase === 'play') {
      setTuxBaseMood(solved || xorKey === WANNACRY_XOR_KEY ? 'happy' : 'idle');
    } else {
      setTuxBaseMood('happy');
    }
  }, [phase, setTuxBaseMood, solved, xorKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isAdvanceKey(e)) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON')
      ) {
        return;
      }
      if (phase === 'chapter') {
        e.preventDefault();
        setPhase('briefing');
      } else if (phase === 'briefing') {
        e.preventDefault();
        setPhase('play');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  useEffect(() => {
    if (autofillFlag) {
      setFlagValue(autofillFlag);
      clearAutofillFlag();
    }
  }, [autofillFlag, clearAutofillFlag]);

  const stepKey = (delta: number) => {
    const next = (xorKey + delta + 256) % 256;
    setXorKey(next);
    setKeyDraft(formatHexByte(next));
    sfx.playKeyClick(sfxEnabled);
  };

  const handleKeyChange = (val: string) => {
    setKeyDraft(val);
    const parsed = parseXorKey(val);
    if (parsed !== null) {
      setXorKey(parsed);
    }
  };

  const hexLines: string[] = [];
  for (let i = 0; i < Math.min(36, WANNACRY_CIPHER_BYTES.length); i += 6) {
    const slice = WANNACRY_CIPHER_BYTES.slice(i, i + 6);
    hexLines.push(
      `${i.toString(16).toUpperCase().padStart(2, '0')}: ${slice
        .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
        .join(' ')}`
    );
  }

  const keyReadable = xorKey === WANNACRY_XOR_KEY;
  const decodedLines = WANNACRY_CIPHER_BYTES.map((b) => {
    const val = (b ^ xorKey) & 0xff;
    if (val === 10) return '\n';
    if (val >= 32 && val <= 126) return String.fromCharCode(val);
    return '·';
  })
    .join('')
    .split('\n');

  const firstCipher = WANNACRY_CIPHER_BYTES[0];
  const firstPlain = (firstCipher ^ xorKey) & 0xff;
  const firstChar =
    firstPlain >= 32 && firstPlain <= 126 ? `'${String.fromCharCode(firstPlain)}'` : '·';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (flagValue.trim().toUpperCase() === WANNACRY_FLAG) {
      setErrorMsg(null);
      clearTuxPulse();
      solveEra('wannacry-2017');
      setPhase('victory');
    } else {
      sfx.playSad(sfxEnabled);
      drainCoffeeEnergy(1.5);
      pulseTuxMood('sad', 1200);
      setErrorMsg('CLÉ OU FLAG REJETÉ');
      setShake(true);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShake(false), 180);
    }
  };

  return (
    <section
      className={styles.screen}
      style={THEME_VARS}
      aria-labelledby="wannacry-heading"
      data-screen="wannacry"
    >
      <div className={styles.ghostYear} aria-hidden="true">
        2017
      </div>

      {phase === 'play' && (
        <div
          className={`${styles.loneStatus} ${
            solved ? styles.statusSafe : styles.statusAlert
          }`}
        >
          {solved ? 'SECTEUR RESTAURÉ' : 'DISQUE CHIFFRÉ'}
        </div>
      )}

      {phase === 'chapter' && (
        <div className={`${styles.titleCard} title-slam`} onClick={() => setPhase('briefing')}>
          <div className={styles.chapterTag}>2017</div>
          <h1 id="wannacry-heading" className={styles.chapterTitle}>
            WANNACRY
          </h1>
          <p className={styles.chapterSub}>CRYPTO XOR SUR DISQUE</p>
          <button
            type="button"
            onClick={() => setPhase('briefing')}
            className={styles.skipHint}
          >
            [ APPUIE SUR UNE TOUCHE ]
          </button>
        </div>
      )}

      {phase === 'briefing' && (
        <div className={`${styles.briefing} title-slam`}>
          <h1 id="wannacry-heading" className={styles.briefHeadline}>
            SECTEUR 01 VERROUILLÉ.
          </h1>
          <p className={styles.briefLine}>
            Retrouve l&apos;octet XOR (0x00..0xFF) qui déchiffre le disque sain (commence par &apos;D&apos;).
          </p>
          <button
            type="button"
            onClick={() => setPhase('play')}
            className={styles.primaryBtn}
          >
            OUVRIR LE DÉCRYPTEUR
          </button>
        </div>
      )}

      {phase === 'play' && (
        <div className={`${styles.workspace} title-slam`}>
          <h1 id="wannacry-heading" className="sr-only">
            Décrypteur XOR WannaCry 2017
          </h1>

          <div className={styles.leftPanel}>
            <div className={styles.sectionLabel}>CLÉ XOR (HEX / DÉC / CHAR)</div>
            <div className={styles.stepRow}>
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => stepKey(-1)}
                aria-label="Clé XOR précédente"
              >
                -
              </button>
              <input
                type="text"
                value={keyDraft}
                onChange={(e) => handleKeyChange(e.target.value)}
                className={styles.stepInput}
                aria-label="Valeur de la clé XOR"
                spellCheck={false}
              />
              <button
                type="button"
                className={styles.stepBtn}
                onClick={() => stepKey(1)}
                aria-label="Clé XOR suivante"
              >
                +
              </button>
            </div>

            <div className={styles.mathNote}>
              {`${formatHexByte(firstCipher)} ^ ${formatHexByte(xorKey)} = ${formatHexByte(
                firstPlain
              )} (${firstChar})`}
            </div>

            <div className={styles.monoBox}>{hexLines.join('\n')}</div>

            <div className={styles.whisperText}>
              {keyReadable
                ? 'Secteur lisible. Clique sur la ligne jaune.'
                : 'Un secteur sain démarre par 0x44 ("D").'}
            </div>
          </div>

          <div className={styles.rightPanel}>
            <div className={styles.sectionLabel}>APERÇU DU SECTEUR DÉCHIFFRÉ</div>
            <div className={`${styles.monoBox} ${keyReadable ? styles.monoReadable : ''}`}>
              {decodedLines.map((line, i) => {
                const hasFlag = keyReadable && line.includes(WANNACRY_FLAG);
                if (hasFlag) {
                  return (
                    <div key={i}>
                      <button
                        type="button"
                        className={styles.clickableLineBtn}
                        onClick={() => {
                          sfx.playHappy(sfxEnabled);
                          setFlagValue(WANNACRY_FLAG);
                          setErrorMsg(null);
                          pulseTuxMood('jumping', 900, 'happy', 1500);
                        }}
                      >
                        {line}
                      </button>
                    </div>
                  );
                }
                return <div key={i}>{line || ' '}</div>;
              })}
            </div>

            <form
              className={`${styles.cliForm} ${shake ? 'is-shaking' : ''}`}
              onSubmit={handleSubmit}
              noValidate
            >
              <span className={styles.cliAngle} aria-hidden="true">
                &gt;
              </span>
              <label htmlFor="wannacry-flag-input" className="sr-only">
                Flag WannaCry
              </label>
              <input
                id="wannacry-flag-input"
                type="text"
                value={flagValue}
                onChange={(e) => setFlagValue(e.target.value)}
                placeholder="FLAG{WANNACRY_...}"
                className={styles.cliInput}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className={styles.execBtn}>
                RESTAURER
              </button>
            </form>

            {errorMsg && (
              <div className={styles.errorLine} role="status">
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'victory' && (
        <div className={`${styles.titleCard} title-slam`}>
          <div className={styles.chapterTag}>2017 // TERMINÉ</div>
          <h1 id="wannacry-heading" className={styles.chapterTitle}>
            DÉCHIFFRÉ
          </h1>
          <p className={styles.chapterSub}>SECTEUR RESTAURÉ AVEC LA CLÉ 0X57.</p>
          <div className={styles.victoryActions}>
            <button
              type="button"
              onClick={() => goToScreen('roulette')}
              className={styles.primaryBtn}
            >
              CONTINUER
            </button>
            <button
              type="button"
              onClick={() => setPhase('play')}
              className={styles.ghostBtn}
            >
              REVOIR LE DÉCRYPTEUR
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
