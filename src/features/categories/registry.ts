import * as Localization from "expo-localization";

import type { Category } from "@/types/category";

import animalesEs from "@data/categories/ES/animals_es.json";
import comidaEs from "@data/categories/ES/foods_es.json";
import deportesEs from "@data/categories/ES/sports_es.json";
import famososEs from "@data/categories/ES/celebrities_es.json";
import gamesEs from "@data/categories/ES/games_es.json";
import logosEs from "@data/categories/ES/logos_es.json";
import musicaEs from "@data/categories/ES/music_es.json";
import peliculasEs from "@data/categories/ES/movies_es.json";
import superheroesEs from "@data/categories/ES/superheroes_es.json";
import tvSeriesEs from "@data/categories/ES/series_es.json";
import worldEs from "@data/categories/ES/world_es.json";
import jobsEs from "@data/categories/ES/jobs_es.json";
import actionsEs from "@data/categories/ES/actions_es.json";
import animeEs from "@data/categories/ES/anime_es.json";
import objectsEs from "@data/categories/ES/objects_es.json";

import animalesEn from "@data/categories/EN/animals_en.json";
import comidaEn from "@data/categories/EN/foods_en.json";
import deportesEn from "@data/categories/EN/sports_en.json";
import famososEn from "@data/categories/EN/celebrities_en.json";
import gamesEn from "@data/categories/EN/games_en.json";
import logosEn from "@data/categories/EN/logos_en.json";
import musicaEn from "@data/categories/EN/music_en.json";
import peliculasEn from "@data/categories/EN/movies_en.json";
import superheroesEn from "@data/categories/EN/superheroes_en.json";
import tvSeriesEn from "@data/categories/EN/series_en.json";
import worldEn from "@data/categories/EN/world_en.json";
import jobsEn from "@data/categories/EN/jobs_en.json";
import actionsEn from "@data/categories/EN/actions_en.json";
import animeEn from "@data/categories/EN/anime_en.json";
import objectsEn from "@data/categories/EN/objects_en.json";

const categoriesEs: Category[] = [
  animalesEs,
  comidaEs,
  deportesEs,
  famososEs,
  gamesEs,
  logosEs,
  musicaEs,
  peliculasEs,
  superheroesEs,
  tvSeriesEs,
  worldEs,
  jobsEs,
  actionsEs,
  animeEs,
  objectsEs,
] as unknown as Category[];

const categoriesEn: Category[] = [
  animalesEn,
  comidaEn,
  deportesEn,
  famososEn,
  gamesEn,
  logosEn,
  musicaEn,
  peliculasEn,
  superheroesEn,
  tvSeriesEn,
  worldEn,
  jobsEn,
  actionsEn,
  animeEn,
  objectsEn,
] as unknown as Category[];

import i18n from "@/i18n";

// Only Spanish and English content exists today — any other device language
// falls back to Spanish rather than guessing at a partial translation.
const deviceLanguage = Localization.getLocales()[0]?.languageCode;

export function getCategories(language?: string): Category[] {
  const lang = (language ?? i18n.language ?? deviceLanguage ?? "es").toLowerCase();
  return lang.startsWith("en") ? categoriesEn : categoriesEs;
}

export const categories: Category[] = getCategories();
