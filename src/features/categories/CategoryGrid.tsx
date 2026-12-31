import { View } from "react-native";

import { getStageAccent } from "@/features/gameplay/stage/palette";
import type { Category } from "@/types/category";

import { categoryIllustrations } from "./illustrations";
import { CATEGORY_CARD_GAP, StageCategoryCard, type StageCategoryCardVariant } from "./StageCategoryCard";

const CARD_GAP = CATEGORY_CARD_GAP;

interface CategoryGridProps {
  categories: Category[];
  onSelect: (categoryId: string) => void;
}

export interface GridCardItem {
  category: Category;
  variant: StageCategoryCardVariant;
  index: number;
}

export interface CategoryGridLayout {
  left: GridCardItem[];
  right: GridCardItem[];
  trailingWide: GridCardItem | null;
}

// Categories are grouped into blocks of 3: one "hero" tall card and a pair of
// regular cards that together match its height. Each block alternates sides to
// create a zigzag rhythm. Remainders are balanced explicitly so the bottom of
// the grid never leaves an empty gap:
// - remainder 1 -> full-width horizontal "wide" banner card below the columns
// - remainder 2 -> one regular "default" card in each column side by side
const BLOCK_SIZE = 3;

export function buildCategoryGridLayout(categories: readonly Category[]): CategoryGridLayout {
  const left: GridCardItem[] = [];
  const right: GridCardItem[] = [];
  let trailingWide: GridCardItem | null = null;
  let index = 0;

  const fullBlockCount = Math.floor(categories.length / BLOCK_SIZE);
  const fullItemsEnd = fullBlockCount * BLOCK_SIZE;

  for (let blockIndex = 0; blockIndex < fullBlockCount; blockIndex++) {
    const start = blockIndex * BLOCK_SIZE;
    const [tall, ...pair] = categories.slice(start, start + BLOCK_SIZE);
    const tallColumn = blockIndex % 2 === 0 ? left : right;
    const pairColumn = blockIndex % 2 === 0 ? right : left;

    tallColumn.push({ category: tall, variant: "hero", index: index++ });
    pair.forEach((category) => pairColumn.push({ category, variant: "default", index: index++ }));
  }

  const remainder = categories.slice(fullItemsEnd);
  if (remainder.length === 1) {
    trailingWide = { category: remainder[0], variant: "wide", index: index++ };
  } else if (remainder.length === 2) {
    left.push({ category: remainder[0], variant: "default", index: index++ });
    right.push({ category: remainder[1], variant: "default", index: index++ });
  }

  return { left, right, trailingWide };
}

function CategoryColumn({
  items,
  onSelect,
}: {
  items: GridCardItem[];
  onSelect: (categoryId: string) => void;
}) {
  return (
    <View className="flex-1" style={{ gap: CARD_GAP }}>
      {items.map(({ category, variant, index }) => (
        <StageCategoryCard
          key={category.id}
          variant={variant}
          index={index}
          illustration={categoryIllustrations[category.id]}
          title={category.titulo}
          description={category.descripcion}
          wordCount={category.palabras.length}
          accent={getStageAccent(category.id)}
          categoryId={category.id}
          onSelect={onSelect}
        />
      ))}
    </View>
  );
}

export function CategoryGrid({ categories, onSelect }: CategoryGridProps) {
  const { left, right, trailingWide } = buildCategoryGridLayout(categories);

  return (
    <View style={{ gap: CARD_GAP }}>
      {left.length > 0 || right.length > 0 ? (
        <View className="flex-row" style={{ gap: CARD_GAP }}>
          <CategoryColumn items={left} onSelect={onSelect} />
          <CategoryColumn items={right} onSelect={onSelect} />
        </View>
      ) : null}

      {trailingWide ? (
        <StageCategoryCard
          key={trailingWide.category.id}
          variant="wide"
          index={trailingWide.index}
          illustration={categoryIllustrations[trailingWide.category.id]}
          title={trailingWide.category.titulo}
          description={trailingWide.category.descripcion}
          wordCount={trailingWide.category.palabras.length}
          accent={getStageAccent(trailingWide.category.id)}
          categoryId={trailingWide.category.id}
          onSelect={onSelect}
        />
      ) : null}
    </View>
  );
}
