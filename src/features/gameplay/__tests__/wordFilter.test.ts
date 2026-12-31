import type { Word } from "@/types/category";

import { filterWordsByDifficulty } from "../wordFilter";

function makeWords(
  easyCount: number,
  normalCount: number,
  hardCount: number,
  untaggedCount = 0,
): Word[] {
  const words: Word[] = [];
  for (let i = 0; i < easyCount; i++) {
    words.push({ id: `e-${i}`, texto: `Easy ${i}`, dificultad: "facil" });
  }
  for (let i = 0; i < normalCount; i++) {
    words.push({ id: `n-${i}`, texto: `Normal ${i}`, dificultad: "normal" });
  }
  for (let i = 0; i < hardCount; i++) {
    words.push({ id: `h-${i}`, texto: `Hard ${i}`, dificultad: "dificil" });
  }
  for (let i = 0; i < untaggedCount; i++) {
    words.push({ id: `u-${i}`, texto: `Untagged ${i}` });
  }
  return words;
}

describe("filterWordsByDifficulty", () => {
  it("returns only easy words for 'facil'", () => {
    const pool = makeWords(20, 20, 20);
    const result = filterWordsByDifficulty(pool, "facil");
    expect(result).toHaveLength(20);
    expect(result.every((w) => w.dificultad === "facil")).toBe(true);
  });

  it("returns easy + normal (and untagged) words for 'normal', excluding hard words", () => {
    const pool = makeWords(15, 15, 20, 5);
    const result = filterWordsByDifficulty(pool, "normal");
    expect(result).toHaveLength(35);
    expect(result.some((w) => w.dificultad === "dificil")).toBe(false);
    expect(result.some((w) => w.dificultad === "facil")).toBe(true);
    expect(result.some((w) => w.dificultad === "normal")).toBe(true);
  });

  it("returns all words for 'dificil'", () => {
    const pool = makeWords(10, 10, 10);
    const result = filterWordsByDifficulty(pool, "dificil");
    expect(result).toHaveLength(30);
  });

  it("falls back to full pool when fewer than minPoolSize words match", () => {
    const pool = makeWords(5, 20, 10);
    const result = filterWordsByDifficulty(pool, "facil");
    expect(result).toHaveLength(35);
  });
});
