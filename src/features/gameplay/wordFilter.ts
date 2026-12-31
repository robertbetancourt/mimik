import type { Word, WordDifficulty } from "@/types/category";

const DEFAULT_MIN_POOL_SIZE = 15;

/**
 * Progressive difficulty filter:
 * - "facil": only easy words (most universal / recognizable)
 * - "normal": easy + normal words (excludes obscure/hard words)
 * - "dificil": all words (easy + normal + hard)
 *
 * Words without an explicit `dificultad` are treated as "normal".
 * Falls back to the full pool if fewer than `minPoolSize` words match.
 */
export function filterWordsByDifficulty(
  words: readonly Word[],
  difficulty: WordDifficulty = "normal",
  minPoolSize = DEFAULT_MIN_POOL_SIZE,
): Word[] {
  if (difficulty === "dificil") {
    return [...words];
  }

  const filtered = words.filter((word) => {
    const level: WordDifficulty = word.dificultad ?? "normal";
    if (difficulty === "facil") {
      return level === "facil";
    }
    return level === "facil" || level === "normal";
  });

  return filtered.length >= minPoolSize ? filtered : [...words];
}
