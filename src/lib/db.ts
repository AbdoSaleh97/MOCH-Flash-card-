import Dexie, { type Table } from "dexie";
import { addDays } from "date-fns";

export interface Flashcard {
  id?: number;
  english: string;
  arabic: string;
  example: string;
  category?: string;
  
  // SRS properties
  status: "new" | "learning" | "graduated";
  repetition: number;
  interval: number;
  easeFactor: number;
  nextReviewDate: string; // ISO format Date string
  createdAt: string;
}

export interface Settings {
  id: string; // We'll just use "settings" as the key
  dailyGoal: number;
  streak: number;
  lastStudiedDate: string | null;
}

export class AppDB extends Dexie {
  flashcards!: Table<Flashcard, number>;
  settings!: Table<Settings, string>;

  constructor() {
    super("FlashcardDB");
    this.version(1).stores({
      flashcards: "++id, english, status, nextReviewDate, category",
      settings: "id",
    });
  }
}

export const db = new AppDB();

// Initialize settings if they don't exist
db.on("populate", () => {
  db.settings.add({
    id: "global",
    dailyGoal: 20,
    streak: 0,
    lastStudiedDate: null,
  });
});
