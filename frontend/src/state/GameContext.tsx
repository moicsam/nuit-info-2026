import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import {
  ERAS,
  ERA_FLAGS,
  HINTS_BY_ERA,
  type EraId,
  type EraScreenId,
} from '../data/eras';
import type { DrinkType } from '../components/espressoRenderer';
import type { TuxEraYear, TuxMood } from '../components/tuxRenderer';

export type ScreenId = 'intro' | 'outro' | 'roulette' | EraScreenId;
export type RoulettePhase = 'title' | 'wheel';
export type StuxnetPhase = 'chapter' | 'briefing' | 'hunt' | 'victory';
export type OverlayId = 'none' | 'hint';

export interface CoffeeHintReveal {
  title: string;
  body: string;
  canAutofillFlag: boolean;
  flagToAutofill?: string;
  targetScreen?: EraScreenId;
  drink: DrinkType;
}

const DEFAULT_HINTS_BY_ERA: Record<EraId, number> = {
  'stuxnet-2010': 0,
  'wannacry-2017': 0,
  'xz-2024': 0,
  'deepwoond-2030': 0,
  'cryptodown-2032': 0,
};

interface PersistedState {
  introSeen: boolean;
  outroSeen: boolean;
  solvedEras: EraId[];
  hintsRevealedByEra: Record<EraId, number>;
  hintsRevealed?: number;
  caffeineCups: number;
  sfxEnabled: boolean;
  activeFileName: string;
}

const STORAGE_KEY = 'musee_terminal_v3_cinematic';

const DEFAULT_PERSISTED: PersistedState = {
  introSeen: false,
  outroSeen: false,
  solvedEras: [],
  hintsRevealedByEra: { ...DEFAULT_HINTS_BY_ERA },
  caffeineCups: 0,
  sfxEnabled: false,
  activeFileName: 'README_ARCHIVE.txt',
};

function loadPersisted(): PersistedState {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const legacyStuxnetHints = typeof parsed.hintsRevealed === 'number' ? parsed.hintsRevealed : 0;
    return {
      ...DEFAULT_PERSISTED,
      ...parsed,
      solvedEras: Array.isArray(parsed.solvedEras)
        ? (parsed.solvedEras as EraId[])
        : [],
      hintsRevealedByEra: {
        ...DEFAULT_HINTS_BY_ERA,
        ...(parsed.hintsRevealedByEra ?? {}),
        ...(parsed.hintsRevealedByEra?.['stuxnet-2010'] === undefined && legacyStuxnetHints > 0
          ? { 'stuxnet-2010': legacyStuxnetHints }
          : {}),
      },
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

export const MAX_COFFEE_ENERGY = 5;

const DRINK_REFILL_CUPS: Record<DrinkType, number> = {
  espresso: 2.0,
  lungo: 3.0,
  cappuccino: 5.0,
};

const SCREEN_TO_ERA_ID: Partial<Record<ScreenId, EraId>> = {
  stuxnet: 'stuxnet-2010',
  wannacry: 'wannacry-2017',
  xz: 'xz-2024',
  deepwoond: 'deepwoond-2030',
  cryptodown: 'cryptodown-2032',
};

const SCREEN_TO_ERA_YEAR: Record<ScreenId, TuxEraYear> = {
  intro: 2010,
  outro: 2010,
  roulette: 2010,
  stuxnet: 2010,
  wannacry: 2017,
  xz: 2024,
  deepwoond: 2030,
  cryptodown: 2032,
};

interface GameContextValue extends PersistedState {
  screen: ScreenId;
  roulettePhase: RoulettePhase;
  stuxnetPhase: StuxnetPhase;
  overlay: OverlayId;
  isTransitioning: boolean;
  autofillFlag: string | null;
  stuxnetSolved: boolean;
  allErasSolved: boolean;
  activeEraId: EraId | null;
  activeEraYear: TuxEraYear;
  hintsRevealed: number;
  isEraSolved: (id: EraId) => boolean;
  tuxMood: TuxMood;
  coffeeModalOpen: boolean;
  isCaffeinated: boolean;
  coffeeEnergy: number;
  maxCoffeeEnergy: number;
  isFatigued: boolean;
  lastCoffeeHint: CoffeeHintReveal | null;
  openCoffeeModal: () => void;
  closeCoffeeModal: () => void;
  drainCoffeeEnergy: (amount: number) => void;
  drinkCoffeeAndRevealHint: (drink: DrinkType) => CoffeeHintReveal;
  setTuxBaseMood: (mood: TuxMood) => void;
  pulseTuxMood: (
    mood: TuxMood,
    durationMs: number,
    followUpMood?: TuxMood,
    followUpMs?: number
  ) => void;
  clearTuxPulse: () => void;
  setRoulettePhase: (phase: RoulettePhase) => void;
  setStuxnetPhase: (phase: StuxnetPhase) => void;
  goToScreen: (target: ScreenId) => void;
  openOverlay: (target: OverlayId) => void;
  setActiveFileName: (name: string) => void;
  solveEra: (id: EraId) => void;
  solveStuxnet: () => void;
  revealNextHint: () => void;
  requestAutofillFlag: (flag: string, targetScreen?: EraScreenId) => void;
  clearAutofillFlag: () => void;
  toggleSfx: () => void;
  finishIntro: () => void;
  replayIntro: () => void;
  playOutro: () => void;
  finishOutro: () => void;
  resetRun: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(loadPersisted);
  const [screen, setScreen] = useState<ScreenId>(() =>
    loadPersisted().introSeen ? 'roulette' : 'intro'
  );
  const [roulettePhase, setRoulettePhase] = useState<RoulettePhase>('title');
  const [stuxnetPhase, setStuxnetPhase] = useState<StuxnetPhase>('chapter');
  const [overlay, setOverlay] = useState<OverlayId>('none');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [autofillFlag, setAutofillFlag] = useState<string | null>(null);
  const [tuxBaseMood, setTuxBaseMood] = useState<TuxMood>('idle');
  const [tuxPulseMood, setTuxPulseMood] = useState<TuxMood | null>(null);
  const [coffeeModalOpen, setCoffeeModalOpen] = useState(false);
  const [isCaffeinated, setIsCaffeinated] = useState(false);
  const [coffeeEnergy, setCoffeeEnergy] = useState<number>(MAX_COFFEE_ENERGY);
  const [lastCoffeeHint, setLastCoffeeHint] = useState<CoffeeHintReveal | null>(null);

  const tuxPulseTimerRef = useRef<number | null>(null);
  const tuxFollowUpTimerRef = useRef<number | null>(null);
  const caffeineTimerRef = useRef<number | null>(null);

  const activeEraId: EraId | null = SCREEN_TO_ERA_ID[screen] ?? null;
  const activeEraYear: TuxEraYear = SCREEN_TO_ERA_YEAR[screen];

  const isEraSolved = useCallback(
    (id: EraId) => persisted.solvedEras.includes(id),
    [persisted.solvedEras]
  );

  const clearTuxTimers = useCallback(() => {
    if (tuxPulseTimerRef.current !== null) {
      window.clearTimeout(tuxPulseTimerRef.current);
      tuxPulseTimerRef.current = null;
    }
    if (tuxFollowUpTimerRef.current !== null) {
      window.clearTimeout(tuxFollowUpTimerRef.current);
      tuxFollowUpTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTuxTimers();
      if (caffeineTimerRef.current !== null) {
        window.clearTimeout(caffeineTimerRef.current);
      }
    };
  }, [clearTuxTimers]);

  const clearTuxPulse = useCallback(() => {
    clearTuxTimers();
    setTuxPulseMood(null);
  }, [clearTuxTimers]);

  const pulseTuxMood = useCallback(
    (
      mood: TuxMood,
      durationMs: number,
      followUpMood?: TuxMood,
      followUpMs = 1500
    ) => {
      clearTuxTimers();
      setTuxPulseMood(mood);
      tuxPulseTimerRef.current = window.setTimeout(() => {
        tuxPulseTimerRef.current = null;
        if (followUpMood) {
          setTuxPulseMood(followUpMood);
          tuxFollowUpTimerRef.current = window.setTimeout(() => {
            tuxFollowUpTimerRef.current = null;
            setTuxPulseMood(null);
          }, followUpMs);
        } else {
          setTuxPulseMood(null);
        }
      }, durationMs);
    },
    [clearTuxTimers]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore private browsing errors
    }
  }, [persisted]);

  const triggerCut = useCallback(
    (after: () => void) => {
      sfx.playChannelCut(persisted.sfxEnabled);
      setIsTransitioning(true);
      window.setTimeout(after, 85);
      window.setTimeout(() => setIsTransitioning(false), 185);
    },
    [persisted.sfxEnabled]
  );

  const goToScreen = useCallback(
    (target: ScreenId) => {
      setOverlay('none');
      const everythingSolved = ERAS.every((e) => persisted.solvedEras.includes(e.id));
      const resolvedTarget: ScreenId =
        target === 'roulette' && everythingSolved && !persisted.outroSeen
          ? 'outro'
          : target;
      if (resolvedTarget === screen) return;
      clearTuxPulse();
      setCoffeeModalOpen(false);
      triggerCut(() => {
        setScreen(resolvedTarget);
        if (resolvedTarget === 'stuxnet') {
          setStuxnetPhase(
            persisted.solvedEras.includes('stuxnet-2010') ? 'hunt' : 'chapter'
          );
        } else if (resolvedTarget === 'roulette') {
          setRoulettePhase('wheel');
        }
      });
    },
    [clearTuxPulse, persisted.outroSeen, persisted.solvedEras, screen, triggerCut]
  );

  const openOverlay = useCallback((target: OverlayId) => {
    setOverlay(target);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (coffeeModalOpen) {
        setCoffeeModalOpen(false);
      } else if (overlay !== 'none') {
        setOverlay('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [coffeeModalOpen, overlay]);

  const setActiveFileName = useCallback((name: string) => {
    setPersisted((prev) => ({ ...prev, activeFileName: name }));
  }, []);

  const solveEra = useCallback(
    (id: EraId) => {
      setPersisted((prev) => {
        if (prev.solvedEras.includes(id)) return prev;
        return {
          ...prev,
          solvedEras: [...prev.solvedEras, id],
        };
      });
      sfx.playMissionClear(persisted.sfxEnabled);
      if (id === 'stuxnet-2010') {
        triggerCut(() => {
          setStuxnetPhase('victory');
        });
      }
    },
    [persisted.sfxEnabled, triggerCut]
  );

  const solveStuxnet = useCallback(() => {
    solveEra('stuxnet-2010');
  }, [solveEra]);

  const targetHintEraId: EraId = activeEraId ?? 'stuxnet-2010';
  const hintsRevealed = persisted.hintsRevealedByEra[targetHintEraId] ?? 0;

  const revealNextHint = useCallback(() => {
    setPersisted((prev) => {
      const current = prev.hintsRevealedByEra[targetHintEraId] ?? 0;
      return {
        ...prev,
        hintsRevealedByEra: {
          ...prev.hintsRevealedByEra,
          [targetHintEraId]: Math.min(3, current + 1),
        },
      };
    });
  }, [targetHintEraId]);

  const requestAutofillFlag = useCallback(
    (flag: string, targetScreen?: EraScreenId) => {
      setAutofillFlag(flag);
      setOverlay('none');
      setCoffeeModalOpen(false);
      const dest: EraScreenId =
        targetScreen ??
        (activeEraId ? ERAS.find((e) => e.id === activeEraId)?.screen ?? 'stuxnet' : 'stuxnet');
      if (screen !== dest) {
        triggerCut(() => {
          setScreen(dest);
          if (dest === 'stuxnet') setStuxnetPhase('hunt');
        });
      } else if (dest === 'stuxnet') {
        setStuxnetPhase('hunt');
      }
    },
    [activeEraId, screen, triggerCut]
  );

  const openCoffeeModal = useCallback(() => {
    setOverlay('none');
    setCoffeeModalOpen(true);
  }, []);

  const closeCoffeeModal = useCallback(() => {
    setCoffeeModalOpen(false);
  }, []);

  const drainCoffeeEnergy = useCallback((amount: number) => {
    setCoffeeEnergy((prev) => Math.max(0, Math.round((prev - amount) * 2) / 2));
  }, []);

  const drinkCoffeeAndRevealHint = useCallback(
    (drink: DrinkType): CoffeeHintReveal => {
      sfx.playCaffeineBoost(persisted.sfxEnabled);
      clearTuxTimers();
      setTuxPulseMood(null);
      setIsCaffeinated(true);
      const refill = DRINK_REFILL_CUPS[drink] ?? 2.5;
      setCoffeeEnergy((prev) =>
        Math.min(MAX_COFFEE_ENERGY, Math.round((prev + refill) * 2) / 2)
      );
      if (caffeineTimerRef.current !== null) {
        window.clearTimeout(caffeineTimerRef.current);
      }
      caffeineTimerRef.current = window.setTimeout(() => {
        caffeineTimerRef.current = null;
        setIsCaffeinated(false);
      }, 12000);

      let revealed: CoffeeHintReveal;
      if (activeEraId) {
        const currentHints = persisted.hintsRevealedByEra[activeEraId] ?? 0;
        const nextHintCount = Math.min(3, currentHints + 1);
        const eraHints = HINTS_BY_ERA[activeEraId];
        const hint = eraHints[Math.max(0, nextHintCount - 1)] ?? eraHints[0];
        const eraScreen = ERAS.find((e) => e.id === activeEraId)?.screen ?? 'stuxnet';

        setPersisted((prev) => ({
          ...prev,
          caffeineCups: (prev.caffeineCups || 0) + 1,
          hintsRevealedByEra: {
            ...prev.hintsRevealedByEra,
            [activeEraId]: nextHintCount,
          },
        }));

        revealed = {
          title: hint.title,
          body: hint.text,
          canAutofillFlag: Boolean(hint.canAutoFill || nextHintCount >= 3),
          flagToAutofill: ERA_FLAGS[activeEraId],
          targetScreen: eraScreen,
          drink,
        };
      } else {
        const nextUnsolved = ERAS.find((e) => !persisted.solvedEras.includes(e.id));
        setPersisted((prev) => ({
          ...prev,
          caffeineCups: (prev.caffeineCups || 0) + 1,
        }));
        revealed = {
          title: 'INDICE CAFÉINÉ // ROULETTE',
          body: nextUnsolved
            ? `Appuie sur LANCER (ou choisis ${nextUnsolved.year} · ${nextUnsolved.codeName}) pour réparer la prochaine faille temporelle !`
            : 'Toutes les failles 2010–2032 sont refermées ! Tu peux rejouer n’importe quelle époque.',
          canAutofillFlag: false,
          drink,
        };
      }

      setLastCoffeeHint(revealed);
      return revealed;
    },
    [
      activeEraId,
      clearTuxTimers,
      persisted.hintsRevealedByEra,
      persisted.sfxEnabled,
      persisted.solvedEras,
    ]
  );

  const clearAutofillFlag = useCallback(() => {
    setAutofillFlag(null);
  }, []);

  const toggleSfx = useCallback(() => {
    setPersisted((prev) => {
      const next = !prev.sfxEnabled;
      if (next) sfx.playTick(true);
      return { ...prev, sfxEnabled: next };
    });
  }, []);

  const stuxnetSolved = isEraSolved('stuxnet-2010');
  const allErasSolved = ERAS.every((e) => persisted.solvedEras.includes(e.id));
  const isFatigued = coffeeEnergy <= 2.5 && !isCaffeinated;

  // Natural time-based fatigue drain while player thinks
  useEffect(() => {
    if (
      screen === 'intro' ||
      screen === 'outro' ||
      coffeeModalOpen ||
      isCaffeinated ||
      (screen === 'stuxnet' && stuxnetPhase === 'victory')
    ) {
      return;
    }
    const inActivePuzzle =
      (screen === 'stuxnet' && stuxnetPhase === 'hunt' && !stuxnetSolved) ||
      (screen !== 'roulette' && screen !== 'stuxnet' && activeEraId !== null && !isEraSolved(activeEraId));
    const intervalMs = inActivePuzzle ? 7000 : 12000;
    const id = window.setInterval(() => {
      drainCoffeeEnergy(0.5);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [
    activeEraId,
    coffeeModalOpen,
    drainCoffeeEnergy,
    isCaffeinated,
    isEraSolved,
    screen,
    stuxnetPhase,
    stuxnetSolved,
  ]);

  const finishIntro = useCallback(() => {
    setPersisted((prev) => (prev.introSeen ? prev : { ...prev, introSeen: true }));
    triggerCut(() => {
      setScreen('roulette');
      setRoulettePhase('title');
    });
  }, [triggerCut]);

  const playOutro = useCallback(() => {
    setOverlay('none');
    setCoffeeModalOpen(false);
    triggerCut(() => {
      setScreen('outro');
    });
  }, [triggerCut]);

  const finishOutro = useCallback(() => {
    setPersisted((prev) => (prev.outroSeen ? prev : { ...prev, outroSeen: true }));
    triggerCut(() => {
      setScreen('roulette');
      setRoulettePhase('wheel');
    });
  }, [triggerCut]);

  const replayIntro = useCallback(() => {
    setOverlay('none');
    setCoffeeModalOpen(false);
    triggerCut(() => {
      setScreen('intro');
    });
  }, [triggerCut]);

  const resetRun = useCallback(() => {
    clearTuxPulse();
    if (caffeineTimerRef.current !== null) {
      window.clearTimeout(caffeineTimerRef.current);
      caffeineTimerRef.current = null;
    }
    setIsCaffeinated(false);
    setCoffeeEnergy(MAX_COFFEE_ENERGY);
    setCoffeeModalOpen(false);
    setLastCoffeeHint(null);
    setTuxBaseMood('idle');
    setPersisted(DEFAULT_PERSISTED);
    setOverlay('none');
    setAutofillFlag(null);
    triggerCut(() => {
      setScreen('intro');
      setRoulettePhase('title');
      setStuxnetPhase('chapter');
    });
  }, [clearTuxPulse, triggerCut]);

  const tuxMood: TuxMood =
    tuxPulseMood ?? (isCaffeinated ? 'caffeinated' : isFatigued ? 'tired' : tuxBaseMood);

  return (
    <GameContext.Provider
      value={{
        ...persisted,
        screen,
        roulettePhase,
        stuxnetPhase,
        overlay,
        isTransitioning,
        autofillFlag,
        stuxnetSolved,
        allErasSolved,
        activeEraId,
        activeEraYear,
        hintsRevealed,
        isEraSolved,
        tuxMood,
        coffeeModalOpen,
        isCaffeinated,
        coffeeEnergy,
        maxCoffeeEnergy: MAX_COFFEE_ENERGY,
        isFatigued,
        lastCoffeeHint,
        openCoffeeModal,
        closeCoffeeModal,
        drainCoffeeEnergy,
        drinkCoffeeAndRevealHint,
        setTuxBaseMood,
        pulseTuxMood,
        clearTuxPulse,
        setRoulettePhase,
        setStuxnetPhase,
        goToScreen,
        openOverlay,
        setActiveFileName,
        solveEra,
        solveStuxnet,
        revealNextHint,
        requestAutofillFlag,
        clearAutofillFlag,
        toggleSfx,
        finishIntro,
        replayIntro,
        playOutro,
        finishOutro,
        resetRun,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
