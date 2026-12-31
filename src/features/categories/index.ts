import type { Category } from "@/types/category";

import { getMixCategory, mixCategory } from "./mix";
import { categories, getCategories } from "./registry";

export { categoryIllustrations } from "./illustrations";
export { getMixCategory, mixCategory, MIX_CATEGORY_ID } from "./mix";

// Mix is always shown first; the product intentionally treats it as the
// default, highest-visibility option ahead of the specific categories.
export const allCategories: Category[] = [mixCategory, ...categories];

export function getAllCategories(language?: string): Category[] {
  return [getMixCategory(language), ...getCategories(language)];
}

export function getCategoryById(id: string, language?: string): Category | undefined {
  return getAllCategories(language).find((category) => category.id === id);
}
