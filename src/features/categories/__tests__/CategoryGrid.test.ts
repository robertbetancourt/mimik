import type { Category } from "@/types/category";

import { buildCategoryGridLayout } from "../CategoryGrid";

jest.mock("../illustrations", () => ({
  categoryIllustrations: {},
}));

jest.mock("../StageCategoryCard", () => ({
  CATEGORY_CARD_GAP: 10,
  StageCategoryCard: () => null,
}));

function makeCategories(count: number): Category[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `cat-${i}`,
    titulo: `Category ${i}`,
    descripcion: `Desc ${i}`,
    version: 1,
    idioma: "es",
    ilustracion: "",
    palabras: [],
  }));
}

describe("buildCategoryGridLayout", () => {
  it("creates alternating hero/pair columns with no trailing wide card when count is divisible by 3", () => {
    const layout = buildCategoryGridLayout(makeCategories(6));
    expect(layout.trailingWide).toBeNull();
    expect(layout.left.map((i) => `${i.category.id}:${i.variant}`)).toEqual([
      "cat-0:hero",
      "cat-4:default",
      "cat-5:default",
    ]);
    expect(layout.right.map((i) => `${i.category.id}:${i.variant}`)).toEqual([
      "cat-1:default",
      "cat-2:default",
      "cat-3:hero",
    ]);
  });

  it("renders the lone remainder category as a full-width wide banner card when count % 3 === 1", () => {
    const layout = buildCategoryGridLayout(makeCategories(16));
    expect(layout.trailingWide).not.toBeNull();
    expect(layout.trailingWide?.category.id).toBe("cat-15");
    expect(layout.trailingWide?.variant).toBe("wide");
    expect(layout.trailingWide?.index).toBe(15);

    // 5 full blocks of 3 -> balanced left/right height (2 hero + 6 default = 10 units each)
    const unitHeight = (items: typeof layout.left) =>
      items.reduce((sum, item) => sum + (item.variant === "hero" ? 2 : 1), 0);
    expect(unitHeight(layout.left)).toBe(unitHeight(layout.right));
  });

  it("places a remainder of 2 categories side by side as balanced default cards when count % 3 === 2", () => {
    const layout = buildCategoryGridLayout(makeCategories(5));
    expect(layout.trailingWide).toBeNull();
    expect(layout.left.map((i) => `${i.category.id}:${i.variant}`)).toEqual([
      "cat-0:hero",
      "cat-3:default",
    ]);
    expect(layout.right.map((i) => `${i.category.id}:${i.variant}`)).toEqual([
      "cat-1:default",
      "cat-2:default",
      "cat-4:default",
    ]);

    const unitHeight = (items: typeof layout.left) =>
      items.reduce((sum, item) => sum + (item.variant === "hero" ? 2 : 1), 0);
    expect(unitHeight(layout.left)).toBe(unitHeight(layout.right));
  });
});
