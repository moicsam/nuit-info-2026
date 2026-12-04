import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { isAdvanceKey } from '../utils/keys';
import { XZ_ADMIN_ENDPOINT, XZ_FLAG } from '../data/eras';
import { useGame } from '../state/GameContext';
import styles from './EraScreen.module.css';

type Phase = 'chapter' | 'briefing' | 'play' | 'victory';

interface HttpSimResponse {
  status: string;
  contentType: string;
  lines: string[];
  linkTargets?: string[];
}

const THEME_VARS = {
  '--era-bg': '#040a0d',
  '--era-surface': '#09151c',
  '--era-surface-alt': '#0f232e',
  '--era-accent': '#4DE8FF',
  '--era-accent-hover': '#9CF3FF',
  '--era-muted': '#7FB5C4',
  '--era-dim': '#436C78',
  '--era-text': '#E8FAFF',
  '--era-on-accent': '#040A0D',
} as React.CSSProperties;

const HTTP_PAGES: Record<string, HttpSimResponse> = {
  '/': {
    status: '200 OK',
    contentType: 'text/html',
    lines: [
      'GET / HTTP/1.1',
      'Host: xz-monitor.local',
      '',
      'XZ-Monitor · Musée du Futur',
      'Ressources publiques : /robots.txt et /assets/manifest.json',
    ],
    linkTargets: ['/robots.txt', '/assets/manifest.json'],
  },
  '/robots.txt': {
    status: '200 OK',
    contentType: 'text/plain',
    lines: [
      'GET /robots.txt HTTP/1.1',
      'Host: xz-monitor.local',
      '',
      'User-agent: *',
      'Allow: /',
      '# Outils de diagnostic : /assets/manifest.json',
    ],
    linkTargets: ['/assets/manifest.json'],
  },
  '/assets/manifest.json': {
    status: '200 OK',
    contentType: 'application/json',
    lines: [
      'GET /assets/manifest.json HTTP/1.1',
      'Host: xz-monitor.local',
      '',
      '{',
      '  "app": "xz-monitor",',
      '  "version": "5.6.1",',
      '  "runtime": "/assets/runtime-config.js"',
      '}',
    ],
    linkTargets: ['/assets/runtime-config.js'],
  },
  '/assets/runtime-config.js': {
    status: '200 OK',
    contentType: 'application/javascript',
    lines: [
      'GET /assets/runtime-config.js HTTP/1.1',
      'Host: xz-monitor.local',
      '',
      '/* Configuration du portail */',
      `const maintenanceRoute = "${XZ_ADMIN_ENDPOINT}";`,
      '// Utilisé par la console interne de maintenance.',
    ],
    linkTargets: [XZ_ADMIN_ENDPOINT],
  },
  [XZ_ADMIN_ENDPOINT]: {
    status: '200 OK',
    contentType: 'application/json',
    lines: [
      `GET ${XZ_ADMIN_ENDPOINT} HTTP/1.1`,
      'Host: xz-monitor.local',
      '',
      '{',
      '  "service": "xz-maintenance",',
      '  "access": "admin",',
      '  "backdoor": "neutralize",',
      `  "flag": "${XZ_FLAG}"`,
      '}',
    ],
  },
  '/changelog': {
    status: '200 OK',
    contentType: 'text/plain',
    lines: [
      'GET /changelog HTTP/1.1',
      'Host: xz-monitor.local',
      '',
      '5.6.1 — Mise à jour du moteur lzma',
      '5.6.0 — Première version du portail',
    ],
  },
};

function normalizePath(raw: string): string {
  const trimmed = raw.trim() || '/';
  if (!trimmed.startsWith('/')) return `/${trimmed}`;
  return trimmed.replace(/\/+$/, '') || '/';
}

export const XzUtilsScreen: React.FC = () => {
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

  const solved = isEraSolved('xz-2024');
  const [phase, setPhase] = useState<Phase>(() => (solved ? 'play' : 'chapter'));
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [pathInput, setPathInput] = useState<string>('/');
  const [discovered, setDiscovered] = useState<string[]>(['/', '/robots.txt', '/changelog']);
  const [flagValue, setFlagValue] = useState<string>(() => (solved ? XZ_FLAG : ''));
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
      setTuxBaseMood(solved || currentPath === XZ_ADMIN_ENDPOINT ? 'happy' : 'idle');
    } else {
      setTuxBaseMood('happy');
    }
  }, [currentPath, phase, setTuxBaseMood, solved]);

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

  const visitRoute = (rawPath: string) => {
    const clean = normalizePath(rawPath);
    setCurrentPath(clean);
    setPathInput(clean);
    sfx.playKeyClick(sfxEnabled);

    const match = HTTP_PAGES[clean];
    if (match?.linkTargets) {
      setDiscovered((prev) => {
        const next = [...prev];
        for (const link of match.linkTargets!) {
          if (!next.includes(link)) next.push(link);
        }
        return next;
      });
    }
  };

  const activeResp: HttpSimResponse = HTTP_PAGES[currentPath] ?? {
    status: '404 Not Found',
    contentType: 'text/plain',
    lines: [
      `GET ${currentPath} HTTP/1.1`,
      'Host: xz-monitor.local',
      '',
      'Ressource introuvable. Explore /robots.txt ou les fichiers découverts.',
    ],
  };

  const handleFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (flagValue.trim().toUpperCase() === XZ_FLAG) {
      setErrorMsg(null);
      clearTuxPulse();
      solveEra('xz-2024');
      setPhase('victory');
    } else {
      sfx.playSad(sfxEnabled);
      drainCoffeeEnergy(1.5);
      pulseTuxMood('sad', 1200);
      setErrorMsg('ENDPOINT OU FLAG INCORRECT');
      setShake(true);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShake(false), 180);
    }
  };

  return (
    <section
      className={styles.screen}
      style={THEME_VARS}
      aria-labelledby="xz-heading"
      data-screen="xz"
    >
      <div className={styles.ghostYear} aria-hidden="true">
        2024
      </div>

      {phase === 'play' && (
        <div
          className={`${styles.loneStatus} ${
            solved ? styles.statusSafe : styles.statusAlert
          }`}
        >
          {solved ? 'ENDPOINT PATCHÉ' : 'BUILD 5.6.1 VULNÉRABLE'}
        </div>
      )}

      {phase === 'chapter' && (
        <div className={`${styles.titleCard} title-slam`} onClick={() => setPhase('briefing')}>
          <div className={styles.chapterTag}>2024</div>
          <h1 id="xz-heading" className={styles.chapterTitle}>
            XZ UTILS
          </h1>
          <p className={styles.chapterSub}>PORTE DÉROBÉE HTTP &amp; SSH</p>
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
          <h1 id="xz-heading" className={styles.briefHeadline}>
            UN ENDPOINT CACHÉ ÉCOUTE.
          </h1>
          <p className={styles.briefLine}>
            Remonte la piste depuis /robots.txt pour débusquer la route d&apos;admin dissimulée.
          </p>
          <button
            type="button"
            onClick={() => setPhase('play')}
            className={styles.primaryBtn}
          >
            INSPECTER LE PORTAIL
          </button>
        </div>
      )}

      {phase === 'play' && (
        <div className={`${styles.workspace} title-slam`}>
          <h1 id="xz-heading" className="sr-only">
            Inspecteur HTTP XZ Utils 2024
          </h1>

          <div className={styles.leftPanel}>
            <div className={styles.sectionLabel}>ROUTES DÉCOUVERTES</div>
            <ul className={styles.listStack}>
              {discovered.map((route) => {
                const active = route === currentPath;
                return (
                  <li key={route}>
                    <button
                      type="button"
                      onClick={() => visitRoute(route)}
                      className={`${styles.navItemBtn} ${
                        active ? styles.navItemActive : ''
                      }`}
                    >
                      <span>{route}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className={styles.whisperText}>
              {currentPath === XZ_ADMIN_ENDPOINT
                ? 'Backdoor trouvée ! Clique sur le flag jaune.'
                : 'Clique sur les liens dans les réponses pour remonter la piste.'}
            </div>
          </div>

          <div className={styles.rightPanel}>
            <form
              className={styles.cliForm}
              onSubmit={(e) => {
                e.preventDefault();
                visitRoute(pathInput);
              }}
            >
              <span className={styles.cliAngle}>GET</span>
              <label htmlFor="xz-path-input" className="sr-only">
                Chemin HTTP
              </label>
              <input
                id="xz-path-input"
                type="text"
                value={pathInput}
                onChange={(e) => setPathInput(e.target.value)}
                className={styles.cliInput}
                spellCheck={false}
              />
              <button type="submit" className={styles.execBtn}>
                ENVOYER
              </button>
            </form>

            <div className={styles.mathNote}>
              {`Statut : ${activeResp.status} · Content-Type : ${activeResp.contentType}`}
            </div>

            <div className={styles.monoBox}>
              {activeResp.lines.map((line, i) => {
                if (line.includes(XZ_FLAG)) {
                  return (
                    <div key={i}>
                      <button
                        type="button"
                        className={styles.clickableLineBtn}
                        onClick={() => {
                          sfx.playHappy(sfxEnabled);
                          setFlagValue(XZ_FLAG);
                          setErrorMsg(null);
                          pulseTuxMood('jumping', 900, 'happy', 1500);
                        }}
                      >
                        {line}
                      </button>
                    </div>
                  );
                }

                const matchedTarget = activeResp.linkTargets?.find((t) =>
                  line.includes(t)
                );
                if (matchedTarget) {
                  return (
                    <div key={i}>
                      <button
                        type="button"
                        className={styles.clickableLineBtn}
                        onClick={() => visitRoute(matchedTarget)}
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
              onSubmit={handleFlagSubmit}
              noValidate
            >
              <span className={styles.cliAngle} aria-hidden="true">
                &gt;
              </span>
              <label htmlFor="xz-flag-input" className="sr-only">
                Flag XZ Utils
              </label>
              <input
                id="xz-flag-input"
                type="text"
                value={flagValue}
                onChange={(e) => setFlagValue(e.target.value)}
                placeholder="FLAG{XZ_UTILS_...}"
                className={styles.cliInput}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className={styles.execBtn}>
                SÉCURISER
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
          <div className={styles.chapterTag}>2024 // TERMINÉ</div>
          <h1 id="xz-heading" className={styles.chapterTitle}>
            SÉCURISÉ
          </h1>
          <p className={styles.chapterSub}>PORTE DÉROBÉE ADMIN FERMÉE.</p>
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
              VOIR L&apos;INSPECTEUR
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
