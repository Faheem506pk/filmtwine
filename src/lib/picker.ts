import "server-only";
import { GENRES, LANGUAGES } from "./genres";
import { ERA_OPTIONS, LENGTH_OPTIONS, MOOD_OPTIONS, PICKER_LANGUAGES, RATING_OPTIONS, WHO_OPTIONS, type PickerChoices } from "./picker-options";
import { runIntent, type Intent, type SuggestResult } from "./suggest";

const G = (name: string) => GENRES.find((g) => g.name === name)!.id;

const MOOD: Record<string, { genres: number[]; label: string }> = {
  cozy: { genres: [G("Comedy"), G("Family"), G("Romance")], label: "feel-good" },
  funny: { genres: [G("Comedy")], label: "funny" },
  scary: { genres: [G("Horror"), G("Thriller")], label: "scary" },
  mind: { genres: [G("Science Fiction"), G("Mystery"), G("Thriller")], label: "mind-bending" },
  emotional: { genres: [G("Drama"), G("Romance")], label: "emotional" },
  exciting: { genres: [G("Action"), G("Adventure"), G("Thriller")], label: "exciting" },
  romantic: { genres: [G("Romance"), G("Comedy")], label: "romantic" },
  epic: { genres: [G("Adventure"), G("Fantasy"), G("Action")], label: "epic" },
  dark: { genres: [G("Crime"), G("Thriller"), G("Drama")], label: "dark and gritty" },
  family: { genres: [G("Family"), G("Animation")], label: "family" },
};

const WHO: Record<string, { genres: number[]; without: number[] }> = {
  alone: { genres: [], without: [] },
  date: { genres: [G("Romance"), G("Comedy")], without: [G("Horror"), G("War")] },
  friends: { genres: [G("Comedy"), G("Action"), G("Adventure")], without: [] },
  family: { genres: [G("Family"), G("Animation"), G("Comedy")], without: [G("Horror"), G("Thriller"), G("Crime"), G("War")] },
};

const allowed = <T extends { value: string }>(list: readonly T[], v: string | undefined) => (v && list.some((o) => o.value === v) ? v : undefined);

/** Checks every choice against the allowed lists, so nothing unexpected reaches the TMDB request. */
export function cleanChoices(raw: Record<string, string | undefined>): PickerChoices {
  return {
    mood: allowed(MOOD_OPTIONS, raw.mood), who: allowed(WHO_OPTIONS, raw.who), era: allowed(ERA_OPTIONS, raw.era),
    length: allowed(LENGTH_OPTIONS, raw.length), rating: allowed(RATING_OPTIONS, raw.rating), lang: allowed(PICKER_LANGUAGES, raw.lang),
    genres: (raw.genres ?? "").split(",").map(Number).filter((id) => GENRES.some((g) => g.id === id)).slice(0, 2),
  };
}

export function pickFromChoices(c: PickerChoices, exclude: number[], pageOffset = 0): Promise<SuggestResult> {
  const year = new Date().getFullYear();
  const mood = c.mood ? MOOD[c.mood] : undefined;
  const who = c.who ? WHO[c.who] : undefined;
  const it: Intent = {
    genres: c.genres,
    moodGenres: [...new Set([...(mood?.genres ?? []), ...(who?.genres ?? [])])],
    without: who?.without ?? [],
    labels: [mood?.label, c.who === "date" ? "date night" : c.who === "friends" ? "for friends" : c.who === "family" ? "for the family" : undefined, c.length === "short" ? "short" : c.length === "long" ? "long" : undefined].filter((x): x is string => !!x),
    best: false, gem: false, keywordPhrases: [], signals: 1,
  };
  if (c.era === "recent") { it.yearFrom = year - 3; it.decade = "recent years"; }
  else if (c.era === "2010s") { it.yearFrom = 2010; it.yearTo = 2019; it.decade = "the 2010s"; }
  else if (c.era === "2000s") { it.yearFrom = 2000; it.yearTo = 2009; it.decade = "the 2000s"; }
  else if (c.era === "90s") { it.yearFrom = 1990; it.yearTo = 1999; it.decade = "the 1990s"; }
  else if (c.era === "80s") { it.yearFrom = 1980; it.yearTo = 1989; it.decade = "the 1980s"; }
  else if (c.era === "classic") { it.yearTo = 1989; it.decade = "the classics"; }
  if (c.lang) { it.language = c.lang; it.languageName = LANGUAGES.find((l) => l.code === c.lang)?.name; }
  if (c.length === "short") it.runtimeLte = 100;
  if (c.length === "long") it.runtimeGte = 140;
  if (c.rating) it.minRating = Number(c.rating);
  return runIntent(it, [], exclude, "", pageOffset);
}
