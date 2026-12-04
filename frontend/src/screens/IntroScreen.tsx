import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { useGame } from '../state/GameContext';
import { isAdvanceKey } from '../utils/keys';
import styles from './IntroScreen.module.css';

interface EraDossierLine {
  kind: 'era';
  year: string;
  code: string;
  desc: string;
  accent: string;
}

interface TextLine {
  kind: 'text';
  text: string;
  accent?: boolean;
}

type BeatLine = TextLine | EraDossierLine;

interface StoryBeat {
  id: string;
  kicker: string;
  lines: BeatLine[];
}

const INTRO_BEATS: StoryBeat[] = [
  {
    id: 'extinction',
    kicker: '01 / 04 // 2026 — LE SILENCE',
    lines: [
      { kind: 'text', text: '> 2026.', accent: true },
      { kind: 'text', text: "La dernière guerre humaine s'est tue." },
      {
        kind: 'text',
        text: 'Sur une Terre silencieuse, seuls les pingouins ont survécu —',
      },
      {
        kind: 'text',
        text: 'libres, solidaires, gardiens des archives numériques du monde.',
      },
    ],
  },
  {
    id: 'prompt',
    kicker: '02 / 04 // ANOMALIE — LE PROMPT INTERDIT',
    lines: [
      { kind: 'text', text: '> UNE NUIT, TUX INTERROGE UNE IA OUBLIÉE...', accent: true },
      { kind: 'text', text: "Un prompt obscur. Un bug critique. L'écran se déchire." },
      { kind: 'text', text: 'Aspiré dans les couloirs du temps, notre mascotte dérive' },
      { kind: 'text', text: 'd’une faille à l’autre sans pouvoir choisir son époque.' },
    ],
  },
  {
    id: 'problems',
    kicker: '03 / 04 // 5 FAILLES — 5 PROBLÈMES À RÉSOUDRE',
    lines: [
      {
        kind: 'text',
        text: '> CINQ BRÈCHES TEMPORELLES MENACENT LE RETOUR :',
        accent: true,
      },
      {
        kind: 'era',
        year: '2010',
        code: 'STUXNET',
        desc: 'un ver sabote des turbines industrielles.',
        accent: '#38FF7A',
      },
      {
        kind: 'era',
        year: '2017',
        code: 'WANNACRY',
        desc: 'un ransomware chiffre les hôpitaux en XOR.',
        accent: '#FF3B5C',
      },
      {
        kind: 'era',
        year: '2024',
        code: 'XZ UTILS',
        desc: 'une porte dérobée infiltre SSH.',
        accent: '#4DE8FF',
      },
      {
        kind: 'era',
        year: '2030',
        code: 'DEEPWOOND',
        desc: 'une IA bancaire fuite des secrets d’État.',
        accent: '#D69EFF',
      },
      {
        kind: 'era',
        year: '2032',
        code: 'CRYPTODOWN',
        desc: 'P = NP détruit toute la cryptographie.',
        accent: '#FF9F1C',
      },
    ],
  },
  {
    id: 'transmission',
    kicker: '04 / 04 // TRANSMISSION — TUX',
    lines: [
      { kind: 'text', text: '> « Salut, moi c’est Tux.', accent: true },
      {
        kind: 'text',
        text: 'Je suis bloqué dans les couloirs du temps — et je fatigue vite.',
      },
      {
        kind: 'text',
        text: 'Garde-moi réveillé avec un café, fais tourner la roue,',
      },
      { kind: 'text', text: 'et aide-moi à résoudre chaque faille pour rentrer. »' },
    ],
  },
];

function lineFullString(line: BeatLine): string {
  if (line.kind === 'text') return line.text;
  return `${line.year} ${line.code} — ${line.desc}`;
}

function totalBeatChars(beat: StoryBeat): number {
  return beat.lines.reduce((acc, line) => acc + lineFullString(line).length, 0);
}

function charDelay(ch: string, atLineEnd: boolean): number {
  if (atLineEnd) return 240;
  if (ch === '.' || ch === '!' || ch === '?' || ch === ':' || ch === '—') return 165;
  if (ch === ',' || ch === ';') return 85;
  return 24;
}

export const IntroScreen: React.FC = () => {
  const { finishIntro, sfxEnabled } = useGame();

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [beatIndex, setBeatIndex] = useState(0);
  const [revealedCount, setRevealedCount] = useState(() =>
    reducedMotion ? totalBeatChars(INTRO_BEATS[0]) : 0
  );

  const typeTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);

  const beat = INTRO_BEATS[beatIndex];
  const maxChars = useMemo(() => totalBeatChars(beat), [beat]);
  const isTyping = revealedCount < maxChars;
  const isLastBeat = beatIndex === INTRO_BEATS.length - 1;

  const clearTimers = useCallback(() => {
    if (typeTimerRef.current !== null) {
      window.clearTimeout(typeTimerRef.current);
      typeTimerRef.current = null;
    }
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Reset count when moving to another beat
  useEffect(() => {
    clearTimers();
    setRevealedCount(reducedMotion ? totalBeatChars(INTRO_BEATS[beatIndex]) : 0);
  }, [beatIndex, clearTimers, reducedMotion]);

  // Character-by-character typewriter progression
  useEffect(() => {
    if (reducedMotion) return;

    if (revealedCount < maxChars) {
      // Find character just typed and whether it sits at a line boundary
      let running = 0;
      let currentChar = ' ';
      let atLineEnd = false;
      for (const line of beat.lines) {
        const s = lineFullString(line);
        if (revealedCount < running + s.length) {
          const offset = revealedCount - running;
          currentChar = s[offset] ?? ' ';
          atLineEnd = offset === s.length - 1;
          break;
        }
        running += s.length;
      }

      if (currentChar.trim() !== '' && revealedCount % 3 === 0) {
        sfx.playTypeTick(sfxEnabled);
      }

      const delay = charDelay(currentChar, atLineEnd);
      typeTimerRef.current = window.setTimeout(() => {
        typeTimerRef.current = null;
        setRevealedCount((prev) => Math.min(maxChars, prev + 1));
      }, delay);

      return () => {
        if (typeTimerRef.current !== null) {
          window.clearTimeout(typeTimerRef.current);
          typeTimerRef.current = null;
        }
      };
    }

    // Typing finished: the player must press a key to continue (no auto-advance)
    return undefined;
  }, [beat.lines, maxChars, reducedMotion, revealedCount, sfxEnabled]);

  const handleAdvance = useCallback(() => {
    clearTimers();
    if (revealedCount < maxChars) {
      setRevealedCount(maxChars);
      return;
    }
    if (!isLastBeat) {
      sfx.playTick(sfxEnabled);
      setBeatIndex((prev) => Math.min(INTRO_BEATS.length - 1, prev + 1));
    } else {
      finishIntro();
    }
  }, [clearTimers, finishIntro, isLastBeat, maxChars, revealedCount, sfxEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        clearTimers();
        finishIntro();
        return;
      }
      if (!isAdvanceKey(e)) return;
      const target = e.target as HTMLElement | null;
      const isConfirm = e.code === 'Space' || e.code === 'Enter';
      if (isConfirm && target && target.tagName === 'BUTTON') return;
      e.preventDefault();
      handleAdvance();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearTimers, finishIntro, handleAdvance]);

  // Slice lines sequentially up to revealedCount and mark active line for blinking cursor
  let consumed = 0;
  let activeLineIdx = beat.lines.length - 1;
  const renderedLines = beat.lines.map((line, idx) => {
    const full = lineFullString(line);
    const start = consumed;
    consumed += full.length;
    const shownChars = Math.max(0, Math.min(full.length, revealedCount - start));
    if (revealedCount <= consumed && activeLineIdx === beat.lines.length - 1) {
      if (revealedCount >= start && (shownChars < full.length || idx === beat.lines.length - 1)) {
        activeLineIdx = idx;
      }
    }
    return { line, shownChars, fullLen: full.length, visible: shownChars > 0 || idx === 0 };
  });

  if (!isTyping) {
    activeLineIdx = beat.lines.length - 1;
  } else {
    // Cursor stays on the last line that currently has characters (or line 0 at count 0)
    let found = 0;
    renderedLines.forEach((item, idx) => {
      if (item.shownChars > 0) found = idx;
    });
    activeLineIdx = found;
  }

  return (
    <section
      className={styles.introStage}
      data-intro-screen="true"
      data-intro-beat={String(beatIndex + 1)}
      data-intro-typing={isTyping ? 'true' : 'false'}
      aria-labelledby="intro-kicker"
      onClick={handleAdvance}
    >
      <div className={styles.storyColumn}>
        <div id="intro-kicker" className={styles.beatKicker}>
          {beat.kicker}
        </div>

        <div className={styles.linesBlock}>
          {renderedLines.map(({ line, shownChars, visible }, idx) => {
            if (!visible) return null;
            const showCursor = idx === activeLineIdx;

            if (line.kind === 'text') {
              return (
                <p
                  key={`${beat.id}-${idx}`}
                  className={`${styles.storyLine} ${
                    line.accent ? styles.storyLineAccent : ''
                  }`}
                >
                  {line.text.slice(0, shownChars)}
                  {showCursor && <span className={styles.cursorBlock} aria-hidden="true" />}
                </p>
              );
            }

            // Era dossier row slice across year + " " + code + " — " + desc
            const yearPart = line.year;
            const codeOffset = yearPart.length + 1;
            const descOffset = codeOffset + line.code.length + 3;

            const yearSlice = yearPart.slice(0, shownChars);
            const codeSlice =
              shownChars > codeOffset
                ? line.code.slice(0, shownChars - codeOffset)
                : '';
            const dashAndDesc =
              shownChars > codeOffset + line.code.length
                ? `— ${line.desc}`.slice(0, shownChars - (codeOffset + line.code.length + 1))
                : '';
            const cleanDesc =
              shownChars >= descOffset
                ? `— ${line.desc.slice(0, shownChars - descOffset)}`
                : dashAndDesc;

            return (
              <div
                key={`${beat.id}-${idx}`}
                className={styles.eraRow}
                data-intro-era={line.year}
              >
                <span className={styles.eraYear} style={{ color: line.accent }}>
                  {yearSlice}
                </span>
                <span className={styles.eraCode}>{codeSlice}</span>
                <span className={styles.eraDesc}>
                  {cleanDesc}
                  {showCursor && <span className={styles.cursorBlock} aria-hidden="true" />}
                </span>
              </div>
            );
          })}
        </div>

        {!isTyping && (
          <div className={styles.pressKey} data-press-key="true">
            {isLastBeat ? '▶ APPUIE SUR UNE TOUCHE POUR ENTRER' : '▶ APPUIE SUR UNE TOUCHE'}
          </div>
        )}

        {isLastBeat && !isTyping && (
          <div className={styles.ctaWrap}>
            <button
              type="button"
              className={styles.enterBtn}
              onClick={(e) => {
                e.stopPropagation();
                finishIntro();
              }}
            >
              ENTRER DANS LE MUSÉE
            </button>
          </div>
        )}
      </div>

      <div className={styles.footerWhisper}>
        <div className={styles.leftWhisper}>
          <span>{`${String(beatIndex + 1).padStart(2, '0')} / ${String(
            INTRO_BEATS.length
          ).padStart(2, '0')}`}</span>
          <span>{isTyping ? 'UNE TOUCHE : ACCÉLÉRER' : 'UNE TOUCHE : CONTINUER'}</span>
        </div>

        <button
          type="button"
          className={styles.skipBtn}
          onClick={(e) => {
            e.stopPropagation();
            clearTimers();
            finishIntro();
          }}
        >
          PASSER [ESC]
        </button>
      </div>
    </section>
  );
};
