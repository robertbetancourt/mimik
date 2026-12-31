import type { Category } from "@/types/category";

import { buildMixWords, resolveActiveMixCategoryIds } from "../mix";

jest.mock("@/i18n", () => ({
  __esModule: true,
  default: {
    language: "es",
    t: (key: string) => key,
  },
}));

jest.mock("../registry", () => ({
  categories: [],
  getCategories: () => [],
}));

const MOCK_CATEGORIES: Category[] = [
  {
    id: "animales",
    titulo: "Animales",
    descripcion: "",
    version: 1,
    idioma: "es",
    ilustracion: "",
    palabras: [
      { id: "perro", texto: "Perro", dificultad: "facil" },
      { id: "ornitorrinco", texto: "Ornitorrinco", dificultad: "dificil" },
    ],
  },
  {
    id: "games",
    titulo: "Juegos",
    descripcion: "",
    version: 1,
    idioma: "es",
    ilustracion: "",
    palabras: [
      { id: "mario", texto: "Mario", dificultad: "facil" },
      { id: "hollow-knight", texto: "Hollow Knight", dificultad: "dificil" },
    ],
  },
];

describe("mix helpers", () => {
  it("preserves dificultad and tags source category metadata on every word", () => {
    const words = buildMixWords(undefined, MOCK_CATEGORIES);
    expect(words).toHaveLength(4);
    expect(words[0]).toEqual({
      id: "animales-perro",
      texto: "Perro",
      dificultad: "facil",
      categoriaId: "animales",
      categoriaTitulo: "Animales",
    });
    expect(words[3]).toEqual({
      id: "games-hollow-knight",
      texto: "Hollow Knight",
      dificultad: "dificil",
      categoriaId: "games",
      categoriaTitulo: "Juegos",
    });
  });

  it("filters Mix words by the selected categories", () => {
    const words = buildMixWords(["animales"], MOCK_CATEGORIES);
    expect(words).toHaveLength(2);
    expect(words.every((w) => w.categoriaId === "animales")).toBe(true);
  });

  it("resolves empty or unknown saved category IDs back to all categories", () => {
    expect(resolveActiveMixCategoryIds([], MOCK_CATEGORIES)).toEqual([
      "animales",
      "games",
    ]);
    expect(resolveActiveMixCategoryIds(["nonexistent"], MOCK_CATEGORIES)).toEqual([
      "animales",
      "games",
    ]);
    expect(resolveActiveMixCategoryIds(["animales", "bad"], MOCK_CATEGORIES)).toEqual([
      "animales",
    ]);
  });
});
