import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type HazardKey = 'gasSmell' | 'liveWires' | 'wallCracks' | 'risingWater';
export type HazardAnswer = 'yes' | 'no' | null;

export type HazardQuestion = {
  key: HazardKey;
  label: string;
  detail: string;
};

export const HAZARD_QUESTIONS: readonly HazardQuestion[] = [
  {
    key: 'gasSmell',
    label: 'Gas smell',
    detail: 'Do you smell gas or hear a hissing pipe?',
  },
  {
    key: 'liveWires',
    label: 'Live wires',
    detail: 'Are there downed, exposed, or sparking wires?',
  },
  {
    key: 'wallCracks',
    label: 'Wall cracks',
    detail: 'Are there major cracks, leaning walls, or sagging ceilings?',
  },
  {
    key: 'risingWater',
    label: 'Rising water',
    detail: 'Is flood water entering or rising around the building?',
  },
];

type AnswersMap = Record<HazardKey, HazardAnswer>;

const INITIAL_ANSWERS: AnswersMap = {
  gasSmell: null,
  liveWires: null,
  wallCracks: null,
  risingWater: null,
};

type SafetyStateContextValue = {
  answers: AnswersMap;
  hasHazard: boolean;
  allAnswered: boolean;
  isSafeToEnter: boolean;
  isCaptureBlocked: boolean;
  hazardCount: number;
  lastCheckedAt: string | null;
  setAnswer: (key: HazardKey, answer: 'yes' | 'no') => void;
  reset: () => void;
};

const SafetyStateContext = createContext<SafetyStateContextValue | null>(null);

export function SafetyStateProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useState<AnswersMap>(INITIAL_ANSWERS);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);

  const setAnswer = useCallback((key: HazardKey, answer: 'yes' | 'no') => {
    setAnswers((prev) => ({ ...prev, [key]: answer }));
    setLastCheckedAt(new Date().toISOString());
  }, []);

  const reset = useCallback(() => {
    setAnswers(INITIAL_ANSWERS);
    setLastCheckedAt(null);
  }, []);

  const value = useMemo<SafetyStateContextValue>(() => {
    const values = Object.values(answers);
    const hazardCount = values.filter((v) => v === 'yes').length;
    const hasHazard = hazardCount > 0;
    const allAnswered = values.every((v) => v !== null);
    const isSafeToEnter = allAnswered && !hasHazard;

    return {
      answers,
      hasHazard,
      allAnswered,
      isSafeToEnter,
      isCaptureBlocked: hasHazard,
      hazardCount,
      lastCheckedAt,
      setAnswer,
      reset,
    };
  }, [answers, lastCheckedAt, setAnswer, reset]);

  return (
    <SafetyStateContext.Provider value={value}>
      {children}
    </SafetyStateContext.Provider>
  );
}

export function useSafetyState(): SafetyStateContextValue {
  const ctx = useContext(SafetyStateContext);
  if (!ctx) {
    throw new Error('useSafetyState must be used inside SafetyStateProvider');
  }
  return ctx;
}
