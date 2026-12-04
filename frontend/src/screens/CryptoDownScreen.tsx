import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { isAdvanceKey } from '../utils/keys';
import { CRYPTODOWN_FLAG } from '../data/eras';
import {
  RSA_CIPHERTEXT,
  RSA_MODULUS,
  RSA_PRIME_P,
  RSA_PRIME_Q,
  RSA_PUBLIC_EXPONENT,
  rsaPlaintext,
} from '../data/rsaCrypto';
import { useGame } from '../state/GameContext';
import styles from './EraScreen.module.css';

type Phase = 'chapter' | 'briefing' | 'play' | 'victory';

const THEME_VARS = {
  '--era-bg': '#0E0803',
  '--era-surface': '#191006',
  '--era-surface-alt': '#271909',
  '--era-accent': '#FF9F1C',
  '--era-accent-hover': '#FFC05C',
  '--era-muted': '#C49A68',
  '--era-dim': '#70512E',
  '--era-text': '#FFF4E3',
  '--era-on-accent': '#0E0803',
} as React.CSSProperties;

const INITIAL_CONSOLE = [
  'Module de cryptanalyse N-FACTOR 1.0 chargé (P = NP prouvé en 2027).',
  'Tape help ou utilise les commandes à gauche.',
];

export const CryptoDownScreen: React.FC = () => {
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

  const solved = isEraSolved('cryptodown-2032');
  const [phase, setPhase] = useState<Phase>(() => (solved ? 'play' : 'chapter'));
  const [consoleLines, setConsoleLines] = useState<string[]>(INITIAL_CONSOLE);
  const [cmdValue, setCmdValue] = useState('');
  const [factoredOnce, setFactoredOnce] = useState(solved);
  const [flagValue, setFlagValue] = useState(() => (solved ? CRYPTODOWN_FLAG : ''));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const consoleRef = useRef<HTMLDivElement | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [consoleLines]);

  useEffect(() => {
    if (phase === 'chapter' || phase === 'briefing') {
      setTuxBaseMood(solved ? 'happy' : 'sad');
    } else if (phase === 'play') {
      const decrypted = consoleLines.some((l) => l.includes(CRYPTODOWN_FLAG));
      setTuxBaseMood(solved || decrypted ? 'happy' : 'idle');
    } else {
      setTuxBaseMood('happy');
    }
  }, [consoleLines, phase, setTuxBaseMood, solved]);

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

  const executeCommand = (rawCmd: string) => {
    const normalized = rawCmd.trim().replace(/\s+/g, ' ');
    if (!normalized) return;
    sfx.playKeyClick(sfxEnabled);

    if (/^clear$/i.test(normalized)) {
      setConsoleLines(['Console effacée. Tape help pour reprendre.']);
      return;
    }

    let outputLines: string[];
    if (/^help$/i.test(normalized)) {
      outputLines = [
        'Commandes disponibles :',
        '  cat public.key                 Afficher N, e et le message chiffré C',
        '  algo-n factor N                Factoriser N en O(N)',
        '  rsa decrypt --prime <nombre>   Déchiffrer C avec p ou q',
        '  clear                          Effacer la console',
      ];
    } else if (/^cat public\.key$/i.test(normalized)) {
      outputLines = [
        'Archive : public.key',
        'Algorithme : RSA · module de 1 128 bits',
        `N = ${RSA_MODULUS.toString()}`,
        `e = ${RSA_PUBLIC_EXPONENT.toString()}`,
        `C = ${RSA_CIPHERTEXT.toString()}`,
      ];
    } else if (/^algo-n factor N$/i.test(normalized)) {
      setFactoredOnce(true);
      outputLines = [
        '[N-FACTOR] Analyse du module : 1 128 bits (340 chiffres)',
        '[N-FACTOR] Factorisation O(N) terminée.',
        `p = ${RSA_PRIME_P.toString()}`,
        `q = ${RSA_PRIME_Q.toString()}`,
        'Un seul facteur premier suffit pour reconstruire la clé privée.',
      ];
    } else if (/^rsa decrypt --prime \d+$/i.test(normalized)) {
      try {
        const primeStr = normalized.match(/\d+$/)?.[0] ?? '0';
        const plaintext = rsaPlaintext(RSA_CIPHERTEXT, BigInt(primeStr));
        outputLines = [
          'Clé privée reconstruite à partir du facteur premier.',
          'Message déchiffré :',
          ...plaintext.split('\n'),
        ];
      } catch (err) {
        outputLines = [
          `Échec : ${err instanceof Error ? err.message : 'Facteur invalide'}`,
        ];
      }
    } else {
      outputLines = [
        `Commande inconnue : ${normalized}`,
        'Tape help pour afficher les commandes disponibles.',
      ];
    }

    setConsoleLines((prev) => [...prev, '', `$ ${normalized}`, ...outputLines]);
  };

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (flagValue.trim().toUpperCase() === CRYPTODOWN_FLAG) {
      setErrorMsg(null);
      clearTuxPulse();
      solveEra('cryptodown-2032');
      setPhase('victory');
    } else {
      sfx.playSad(sfxEnabled);
      drainCoffeeEnergy(1.5);
      pulseTuxMood('sad', 1200);
      setErrorMsg('FLAG CRYPTO INCORRECT');
      setShake(true);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShake(false), 180);
    }
  };

  return (
    <section
      className={styles.screen}
      style={THEME_VARS}
      aria-labelledby="cryptodown-heading"
      data-screen="cryptodown"
    >
      <div className={styles.ghostYear} aria-hidden="true">
        2032
      </div>

      {phase === 'play' && (
        <div
          className={`${styles.loneStatus} ${
            solved ? styles.statusSafe : undefined
          }`}
        >
          {solved ? 'RSA RECONSTRUIT' : 'RSA-1128 CHIFFRÉ'}
        </div>
      )}

      {phase === 'chapter' && (
        <div className={`${styles.titleCard} title-slam`} onClick={() => setPhase('briefing')}>
          <div className={styles.chapterTag}>2032</div>
          <h1 id="cryptodown-heading" className={styles.chapterTitle}>
            CRYPTODOWN
          </h1>
          <p className={styles.chapterSub}>P = NP · FACTORISATION N</p>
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
          <h1 id="cryptodown-heading" className={styles.briefHeadline}>
            RSA EST TOMBÉ EN O(N).
          </h1>
          <p className={styles.briefLine}>
            Factorise la clé publique 1128 bits avec algo-n puis déchiffre le canal secret.
          </p>
          <button
            type="button"
            onClick={() => setPhase('play')}
            className={styles.primaryBtn}
          >
            OUVRIR N-FACTOR
          </button>
        </div>
      )}

      {phase === 'play' && (
        <div className={`${styles.workspace} title-slam`}>
          <h1 id="cryptodown-heading" className="sr-only">
            Console N-FACTOR CryptoDown 2032
          </h1>

          <div className={styles.leftPanel}>
            <div className={styles.sectionLabel}>OUTILS N-FACTOR</div>
            <ul className={styles.listStack}>
              <li>
                <button
                  type="button"
                  className={styles.navItemBtn}
                  onClick={() => executeCommand('help')}
                >
                  <span>help</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItemBtn}
                  onClick={() => executeCommand('cat public.key')}
                >
                  <span>cat public.key</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.navItemBtn}
                  onClick={() => executeCommand('algo-n factor N')}
                >
                  <span>algo-n factor N</span>
                </button>
              </li>
              {factoredOnce && (
                <li>
                  <button
                    type="button"
                    className={`${styles.navItemBtn} ${styles.navItemActive}`}
                    onClick={() =>
                      executeCommand(`rsa decrypt --prime ${RSA_PRIME_P.toString()}`)
                    }
                  >
                    <span>rsa decrypt --prime p</span>
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className={styles.navItemBtn}
                  onClick={() => executeCommand('clear')}
                >
                  <span>clear</span>
                </button>
              </li>
            </ul>

            <div className={styles.whisperText}>
              {factoredOnce
                ? 'Facteur p prêt ! Lance rsa decrypt --prime p.'
                : 'Commence par cat public.key puis algo-n factor N.'}
            </div>
          </div>

          <div className={styles.rightPanel}>
            <div className={styles.monoBox} ref={consoleRef}>
              {consoleLines.map((line, i) => {
                if (line.includes(CRYPTODOWN_FLAG)) {
                  return (
                    <div key={i}>
                      <button
                        type="button"
                        className={styles.clickableLineBtn}
                        onClick={() => {
                          sfx.playHappy(sfxEnabled);
                          setFlagValue(CRYPTODOWN_FLAG);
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
              className={styles.cliForm}
              onSubmit={(e) => {
                e.preventDefault();
                executeCommand(cmdValue);
                setCmdValue('');
              }}
            >
              <span className={styles.cliAngle}>$</span>
              <label htmlFor="cryptodown-cmd-input" className="sr-only">
                Commande N-FACTOR
              </label>
              <input
                id="cryptodown-cmd-input"
                type="text"
                value={cmdValue}
                onChange={(e) => setCmdValue(e.target.value)}
                placeholder="algo-n factor N"
                className={styles.cliInput}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className={styles.execBtn}>
                EXÉCUTER
              </button>
            </form>

            <form
              className={`${styles.cliForm} ${shake ? 'is-shaking' : ''}`}
              onSubmit={handleFlagSubmit}
              noValidate
            >
              <span className={styles.cliAngle} aria-hidden="true">
                &gt;
              </span>
              <label htmlFor="cryptodown-flag-input" className="sr-only">
                Flag CryptoDown
              </label>
              <input
                id="cryptodown-flag-input"
                type="text"
                value={flagValue}
                onChange={(e) => setFlagValue(e.target.value)}
                placeholder="FLAG{N_ALGORITHM_...}"
                className={styles.cliInput}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className={styles.execBtn}>
                VALIDER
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
          <div className={styles.chapterTag}>2032 // TERMINÉ</div>
          <h1 id="cryptodown-heading" className={styles.chapterTitle}>
            DÉCHIFFRÉ
          </h1>
          <p className={styles.chapterSub}>CANAL RSA-1128 PERCÉ ET SÉCURISÉ.</p>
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
              VOIR LA CONSOLE
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
