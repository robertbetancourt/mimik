import i18n from "@/i18n";
import type { Category, Word } from "@/types/category";

import { getCategories } from "./registry";

export const MIX_CATEGORY_ID = "mix";

/**
 * Broad, accessible categories suited for mixed-age family/friends groups
 * (excludes niche pop-culture categories like anime, video games, TV series,
 * superheroes, logos, and celebrities — users can still toggle any of them on).
 */
export const FAMILY_MIX_CATEGORY_IDS = [
  "animales",
  "food",
  "actions",
  "objects",
  "jobs",
  "deportes",
  "peliculas",
  "musica",
  "world",
] as const;

export function resolveActiveMixCategoryIds(
  savedIds: readonly string[],
  sourceCategories: readonly Category[] = getCategories(),
): string[] {
  const validIds = new Set(sourceCategories.map((c) => c.id));
  const filtered = savedIds.filter((id) => validIds.has(id));
  if (filtered.length > 0) return filtered;
  return sourceCategories.map((c) => c.id);
}

/**
 * Builds the combined word pool for Mix while preserving each word's
 * `dificultad` and tagging its source category (`categoriaId`, `categoriaTitulo`)
 * so difficulty filtering and the in-turn category hint badge work properly.
 */
export function buildMixWords(
  selectedCategoryIds?: readonly string[],
  sourceCategories: readonly Category[] = getCategories(),
): Word[] {
  const activeIds =
    selectedCategoryIds && selectedCategoryIds.length > 0
      ? new Set(resolveActiveMixCategoryIds(selectedCategoryIds, sourceCategories))
      : null;

  return sourceCategories
    .filter((category) => !activeIds || activeIds.has(category.id))
    .flatMap((category) =>
      category.palabras.map((word) => ({
        id: `${category.id}-${word.id}`,
        texto: word.texto,
        dificultad: word.dificultad,
        categoriaId: category.id,
        categoriaTitulo: category.titulo,
      })),
    );
}

export function getMixCategory(language?: string): Category {
  const lang = language ?? i18n.language;
  const source = getCategories(lang);
  return {
    id: MIX_CATEGORY_ID,
    titulo: i18n.t("mix.title", { lng: lang }),
    descripcion: i18n.t("mix.description", { lng: lang }),
    version: 1,
    idioma: lang,
    ilustracion: "assets/images/categories/mix.png",
    palabras: buildMixWords(undefined, source),
  };
}

export const mixCategory: Category = getMixCategory();
