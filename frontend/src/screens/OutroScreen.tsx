import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { useGame } from '../state/GameContext';
import { isAdvanceKey } from '../utils/keys';
import styles from './IntroScreen.module.css';

interface OutroLine {
  text: string;
  accent?: boolean;
}

interface OutroSlide {
  id: string;
  kicker: string;
  lines: OutroLine[];
}

const OUTRO_SLIDES: OutroSlide[] = [
  {
    id: 'congrats',
    kicker: '01 / 05 // FÉLICITATIONS',
    lines: [
      { text: '> FÉLICITATIONS.', accent: true },
      { text: 'Cinq brèches. Cinq époques. Cinq verrous brisés.' },
      { text: 'Tu as arraché Tux aux couloirs du temps.' },
    ],
  },
  {
    id: 'dossier',
    kicker: '02 / 05 // DOSSIER CLOS — CE QUE TU AS RÉPARÉ',
    lines: [
      { text: '> LES CINQ FAILLES SONT REFERMÉES :', accent: true },
      { text: '2010 STUXNET — les turbines retrouvent leurs 1064 Hz.' },
      { text: '2017 WANNACRY — les disques des hôpitaux sont déchiffrés.' },
      { text: '2024 XZ UTILS — la porte dérobée SSH est murée.' },
      { text: '2030 DEEPWOOND — le secret d’État reste dans son coffre.' },
      { text: '2032 CRYPTODOWN — le canal RSA est percé, puis scellé.' },
    ],
  },
  {
    id: 'loop',
    kicker: '03 / 05 // LA BOUCLE SE REFERME',
    lines: [
      { text: '> CHAQUE FAILLE RÉPARÉE A RECOUSU UN FIL DU TEMPS.', accent: true },
      { text: 'Le prompt interdit s’efface de la mémoire de l’IA oubliée.' },
      { text: 'L’écran qui s’était déchiré se recolle, pixel par pixel.' },
    ],
  },
  {
    id: 'return',
    kicker: '04 / 05 // 2026 — LE RETOUR',
    lines: [
      { text: '> TUX ATTERRIT EN 2026.', accent: true },
      { text: 'Sur la Terre silencieuse, les archives sont intactes.' },
      { text: 'Les pingouins l’accueillent sur la banquise numérique.' },
      { text: 'Il leur raconte tout, un dernier café à la main.' },
    ],
  },
  {
    id: 'transmission',
    kicker: '05 / 05 // TRANSMISSION — TUX',
    lines: [
      { text: '> « Merci, humain.', accent: true },
      { text: 'Sans toi, je courrais encore d’une faille à l’autre.' },
      { text: 'Retiens la leçon : mets à jour, sauvegarde, vérifie,' },
      { text: 'et ne fais jamais confiance les yeux fermés. »' },
      { text: '— FIN —', accent: true },
    ],
  },
];

function slideChars(slide: OutroSlide): number {
  return slide.lines.reduce((acc, line) => acc + line.text.length, 0);
}

function charDelay(ch: string, atLineEnd: boolean): number {
  if (atLineEnd) return 240;
  if (ch === '.' || ch === '!' || ch === '?' || ch === ':' || ch === '—') return 165;
  if (ch === ',' || ch === ';') return 85;
  return 24;
}

export const OutroScreen: React.FC = () => {
  const { finishOutro, sfxEnabled } = useGame();

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [slideIndex, setSlideIndex] = useState(0);
  const [revealedCount, setRevealedCount] = useState(() =>
    reducedMotion ? slideChars(OUTRO_SLIDES[0]) : 0
  );
  const typeTimerRef = useRef<number | null>(null);

  const slide = OUTRO_SLIDES[slideIndex];
  const maxChars = useMemo(() => slideChars(slide), [slide]);
  const isTyping = revealedCount < maxChars;
  const isLastSlide = slideIndex === OUTRO_SLIDES.length - 1;

  const clearTimer = useCallback(() => {
    if (typeTimerRef.current !== null) {
      window.clearTimeout(typeTimerRef.current);
      typeTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  useEffect(() => {
    clearTimer();
    setRevealedCount(reducedMotion ? slideChars(OUTRO_SLIDES[slideIndex]) : 0);
  }, [slideIndex, clearTimer, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || revealedCount >= maxChars) return undefined;

    let running = 0;
    let currentChar = ' ';
    let atLineEnd = false;
    for (const line of slide.lines) {
      if (revealedCount < running + line.text.length) {
        const offset = revealedCount - running;
        currentChar = line.text[offset] ?? ' ';
        atLineEnd = offset === line.text.length - 1;
        break;
      }
      running += line.text.length;
    }

    if (currentChar.trim() !== '' && revealedCount % 3 === 0) {
      sfx.playTypeTick(sfxEnabled);
    }

    typeTimerRef.current = window.setTimeout(() => {
      typeTimerRef.current = null;
      setRevealedCount((prev) => Math.min(maxChars, prev + 1));
    }, charDelay(currentChar, atLineEnd));

    return () => clearTimer();
  }, [clearTimer, maxChars, reducedMotion, revealedCount, sfxEnabled, slide.lines]);

  const handleAdvance = useCallback(() => {
    clearTimer();
    if (revealedCount < maxChars) {
      setRevealedCount(maxChars);
      return;
    }
    if (!isLastSlide) {
      sfx.playTick(sfxEnabled);
      setSlideIndex((prev) => Math.min(OUTRO_SLIDES.length - 1, prev + 1));
    } else {
      sfx.playHappy(sfxEnabled);
      finishOutro();
    }
  }, [clearTimer, finishOutro, isLastSlide, maxChars, revealedCount, sfxEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        clearTimer();
        finishOutro();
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
  }, [clearTimer, finishOutro, handleAdvance]);

  // Cursor sits on the last line that currently shows characters
  let consumed = 0;
  let cursorLine = 0;
  const rendered = slide.lines.map((line, idx) => {
    const start = consumed;
    consumed += line.text.length;
    const shown = Math.max(0, Math.min(line.text.length, revealedCount - start));
    if (shown > 0) cursorLine = idx;
    return { line, shown };
  });
  if (!isTyping) cursorLine = slide.lines.length - 1;

  return (
    <section
      className={styles.introStage}
      data-outro-screen="true"
      data-outro-slide={String(slideIndex + 1)}
      data-outro-typing={isTyping ? 'true' : 'false'}
      aria-labelledby="outro-kicker"
      onClick={handleAdvance}
    >
      <div className={styles.storyColumn}>
        <div id="outro-kicker" className={styles.beatKicker}>
          {slide.kicker}
        </div>

        <div className={styles.linesBlock}>
          {rendered.map(({ line, shown }, idx) => {
            if (shown === 0 && idx !== 0) return null;
            return (
              <p
                key={`${slide.id}-${idx}`}
                className={`${styles.storyLine} ${line.accent ? styles.storyLineAccent : ''}`}
              >
                {line.text.slice(0, shown)}
                {idx === cursorLine && (
                  <span className={styles.cursorBlock} aria-hidden="true" />
                )}
              </p>
            );
          })}
        </div>

        {!isTyping && (
          <div className={styles.pressKey} data-press-key="true">
            {isLastSlide ? '▶ APPUIE SUR UNE TOUCHE POUR REVENIR AU MUSÉE' : '▶ APPUIE SUR UNE TOUCHE'}
          </div>
        )}

        {isLastSlide && !isTyping && (
          <div className={styles.ctaWrap}>
            <button
              type="button"
              className={styles.enterBtn}
              onClick={(e) => {
                e.stopPropagation();
                finishOutro();
              }}
            >
              RETOUR AU MUSÉE
            </button>
          </div>
        )}
      </div>

      <div className={styles.footerWhisper}>
        <div className={styles.leftWhisper}>
          <span>{`${String(slideIndex + 1).padStart(2, '0')} / ${String(
            OUTRO_SLIDES.length
          ).padStart(2, '0')}`}</span>
          <span>{isTyping ? 'UNE TOUCHE : ACCÉLÉRER' : 'UNE TOUCHE : CONTINUER'}</span>
        </div>

        <button
          type="button"
          className={styles.skipBtn}
          onClick={(e) => {
            e.stopPropagation();
            clearTimer();
            finishOutro();
          }}
        >
          PASSER [ESC]
        </button>
      </div>
    </section>
  );
};
