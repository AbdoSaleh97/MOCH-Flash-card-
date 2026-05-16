/**
 * Simple SuperMemo-2 Spaced Repetition System logic.
 */
import { addDays, isPast, isToday, startOfDay, parseISO } from "date-fns";
import type { Flashcard } from "./db";

// Grades:
// 0: Complete blackout
// 1: Incorrect
// 2: Incorrect, but upon seeing the correct answer it seemed easy to remember
// 3: Correct response recalled with serious difficulty
// 4: Correct response after a hesitation
// 5: Perfect response

export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export function updateFlashcardSRS(card: Flashcard, grade: Grade): Flashcard {
  let { repetition, interval, easeFactor } = card;

  if (grade >= 3) {
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetition++;
  } else {
    repetition = 0;
    interval = 1;
  }

  // Update ease factor (min 1.3)
  easeFactor = easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  const nextReviewDate = startOfDay(addDays(new Date(), interval)).toISOString();

  const status = repetition > 3 ? "graduated" : grade >= 3 ? "learning" : "new";

  return {
    ...card,
    repetition,
    interval,
    easeFactor,
    nextReviewDate,
    status,
  };
}
