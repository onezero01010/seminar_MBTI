import { type ReactNode, useEffect, useMemo, useReducer } from "react";
import { QuizContext, type QuizContextValue } from "./quizContextCore";
import type { AnswerChoice, Answers, Profile } from "../types";

interface QuizState {
  answers: Answers;
  profile: Profile;
}

type QuizAction =
  | { type: "answer"; questionId: number; choice: AnswerChoice }
  | { type: "profile"; profile: Profile }
  | { type: "reset" };

const STORAGE_KEY = "salesian-companion-answers";
const PROFILE_KEY = "salesian-companion-profile";
const emptyProfile: Profile = { name: "", location: "" };

function reducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case "answer":
      return {
        ...state,
        answers: {
          ...state.answers,
          [action.questionId]: action.choice,
        },
      };
    case "profile":
      return { ...state, profile: action.profile };
    case "reset":
      // 한 기기를 여러 수녀님이 돌려 쓸 수 있으니 이름·위치도 함께 비운다.
      return { answers: {}, profile: emptyProfile };
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const stored = window.sessionStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialState(): QuizState {
  return {
    answers: readJson<Answers>(STORAGE_KEY, {}),
    profile: { ...emptyProfile, ...readJson<Partial<Profile>>(PROFILE_KEY, {}) },
  };
}

export function QuizProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, getInitialState);

  useEffect(() => {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state.answers));
  }, [state.answers]);

  useEffect(() => {
    window.sessionStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
  }, [state.profile]);

  const value = useMemo<QuizContextValue>(
    () => ({
      answers: state.answers,
      profile: state.profile,
      answerQuestion: (questionId, choice) =>
        dispatch({ type: "answer", questionId, choice }),
      setProfile: (profile) => dispatch({ type: "profile", profile }),
      reset: () => dispatch({ type: "reset" }),
    }),
    [state.answers, state.profile],
  );

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}
