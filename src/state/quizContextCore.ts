import { createContext } from "react";
import type { AnswerChoice, Answers, Profile } from "../types";

export interface QuizContextValue {
  answers: Answers;
  profile: Profile;
  answerQuestion: (questionId: number, choice: AnswerChoice) => void;
  setProfile: (profile: Profile) => void;
  reset: () => void;
}

export const QuizContext = createContext<QuizContextValue | null>(null);
