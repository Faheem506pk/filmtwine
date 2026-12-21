import "server-only";
import { GENRES, LANGUAGES, genreName } from "./genres";
import { findMovie, tmdb } from "./tmdb";
import type { Movie, MovieResponse } from "./types";

// Filmtwine reads the request with plain rules (genres, moods, decades, languages, "like <movie>") and
// answers from TMDB. No AI service and no extra key are involved.

export interface Pick { movie: Movie; reason: string }
export interface SuggestResult { reply: string; picks: Pick[]; followUps: string[] }
export interface TasteItem { id: number; title: string }

const G = (name: string) => GENRES.find((g) => g.name === name)!.id;

// Words people use for each genre.
const GENRE_WORDS: [RegExp, number, string][] = [
  [/\b(action|fight|fighting|martial arts|explosive)\b/, G("Action"), "action"],
  [/\b(adventure|quest|journey|expedition)\b/, G("Adventure"), "adventure"],
  [/\b(animation|animated|cartoon|anime|pixar|disney)\b/, G("Animation"), "animated"],
  [/\b(comedy|comedies|funny|hilarious|laugh|laughs|humou?r|goofy|witty)\b/, G("Comedy"), "funny"],
  [/\b(crime|gangster|mafia|heist|detective|noir)\b/, G("Crime"), "crime"],
  [/\b(documentary|documentaries|docu)\b/, G("Documentary"), "documentary"],
  [/\b(drama|dramatic|emotional|character study)\b/, G("Drama"), "drama"],
  [/\b(family|kids|children|child|all ages)\b/, G("Family"), "family"],
  [/\b(fantasy|magic|magical|wizard|dragons?|fairy tale)\b/, G("Fantasy"), "fantasy"],
  [/\b(history|historical|period piece|true story|based on a true)\b/, G("History"), "historical"],
  [/\b(horror|scary|creepy|haunted|ghost|zombie|slasher|spooky|terrifying)\b/, G("Horror"), "horror"],
  [/\b(musical|music|concert|band|singer)\b/, G("Music"), "music"],
  [/\b(mystery|whodunit|whodunnit|puzzle)\b/, G("Mystery"), "mystery"],
  [/\b(romance|romantic|love story|rom-?com|date night)\b/, G("Romance"), "romantic"],
  [/\b(sci-?fi|science fiction|space|futuristic|alien|aliens|robots?|time travel|dystopia|dystopian)\b/, G("Science Fiction"), "sci-fi"],
  [/\b(thriller|suspense|suspenseful|tense|edge of (my|your) seat)\b/, G("Thriller"), "thriller"],
  [/\b(war|soldier|battlefield|world war|wwii)\b/, G("War"), "war"],
  [/\b(western|cowboy|cowboys|wild west)\b/, G("Western"), "western"],
];

// Moods map to a spread of genres, so the results feel right even without a genre word.
const MOODS: [RegExp, number[], string][] = [
  [/\b(cozy|cosy|feel-?good|wholesome|heartwarming|comfort|uplifting|light-?hearted|relaxing|chill)\b/, [G("Comedy"), G("Family"), G("Romance")], "feel-good"],
  [/\b(dark|gritty|intense|bleak|disturbing)\b/, [G("Crime"), G("Thriller"), G("Drama")], "dark and intense"],
  [/\b(mind-?bending|twist|twists|plot twist|clever|cerebral|smart|puzzling|head-?scratcher)\b/, [G("Science Fiction"), G("Mystery"), G("Thriller")], "mind-bending"],
  [/\b(sad|cry|crying|tearjerker|tear-?jerker|moving|touching)\b/, [G("Drama"), G("Romance")], "emotional"],
  [/\b(exciting|thrilling|adrenaline|fast-?paced|edge)\b/, [G("Action"), G("Adventure"), G("Thriller")], "fast-paced"],
  [/\b(epic|grand|sweeping|blockbuster)\b/, [G("Adventure"), G("Fantasy"), G("Action")], "epic"],
  [/\b(inspiring|inspirational|motivating|motivational)\b/, [G("Drama"), G("History")], "inspiring"],
];

const LANG_WORDS: Record<string, string> = {
  english: "en", hindi: "hi", bollywood: "hi", urdu: "ur", punjabi: "pa", korean: "ko", "k-drama": "ko", japanese: "ja", chinese: "zh", french: "fr", spanish: "es", german: "de", italian: "it", turkish: "tr",
};

const STOP = new Set(("a an the and or but of to in on for with about like some any good great best nice really very just something anything want wanna watch watching see show give suggest recommend me my i we you us please movie movies film films flick something feel feeling night evening weekend tonight today now new old more most that this those these it is are be some kind type sort style stuff nothing too not no only with without something looking look need needs maybe also than then when where while which who what rainy sunday monday friday saturday tonight night afternoon morning weekend alone friends bored lazy surprise random whatever anything everything surprise date").split(" "));

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9'\- ]+/g, " ").replace(/\s+/g, " ").trim();

interface Intent {
  genres: number[];
  moodGenres: number[];
  without: number[];
  labels: string[];
  yearFrom?: number;
  yearTo?: number;
  decade?: string;
  language?: string;
  languageName?: string;
  minRating?: number;
  best: boolean;
  gem: boolean;
  runtimeLte?: number;
  runtimeGte?: number;
  likeTitle?: string;
  keywordPhrases: string[];
  signals: number;
}

function parse(message: string): Intent {
  const text = clean(message);
  const year = new Date().getFullYear();
  const it: Intent = { genres: [], moodGenres: [], without: [], labels: [], best: false, gem: false, keywordPhrases: [], signals: 0 };
  let rest = ` ${text} `;
  const eat = (re: RegExp) => { rest = rest.replace(new RegExp(re.source, "g"), " "); };

  // Negation first, so "nothing too scary" does not turn into a horror search.
  const neg = /\b(?:not|nothing|no|without|avoid)\s+(?:too\s+|very\s+)?(violent|violence|scary|gory|gore|dark|horror|bloody)\b/;
  if (neg.test(text)) {
    it.without.push(G("Horror"), G("Crime"), G("War"));
    it.labels.push("not too intense");
    it.signals++;
    eat(neg);
    rest = rest.replace(/\b(violent|violence|scary|gory|gore|bloody)\b/g, " ");
  }

  const like = message.match(/(?:\b(?:like|similar to|such as|reminds? me of|in the style of|fans? of|loved|enjoyed|after watching)\s+|["“])([A-Za-z0-9][^,.;!?"”]{1,60}?)(?=["”]|\s+(?:but|and|with|that|except|only|set|from|in|nothing|not|or)\b|[,.;!?]|$)/i);
  if (like) {
    it.likeTitle = like[1].trim();
    it.signals++;
    rest = rest.replace(new RegExp(like[1].toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().split(" ").join("\\s+"), "g"), " ");
  }

  for (const [re, id, label] of GENRE_WORDS) {
    if (re.test(rest) && !it.genres.includes(id) && it.genres.length < 2) {
      it.genres.push(id);
      it.labels.push(label);
      it.signals++;
    }
    eat(re);
  }
  for (const [re, ids, label] of MOODS) {
    if (re.test(rest)) {
      for (const id of ids) if (!it.moodGenres.includes(id)) it.moodGenres.push(id);
      it.labels.push(label);
      it.signals++;
    }
    eat(re);
  }

  const dec = rest.match(/\b(?:(19|20)(\d)0s|(\d)0s)\b/);
  if (dec) {
    const start = dec[1] ? Number(`${dec[1]}${dec[2]}0`) : Number(dec[3]) <= 2 ? 2000 + Number(dec[3]) * 10 : 1900 + Number(dec[3]) * 10;
    it.yearFrom = start;
    it.yearTo = start + 9;
    it.decade = `the ${start}s`;
    it.signals++;
    eat(/\b(?:(19|20)\d0s|\d0s)\b/);
  } else if (/\b(recent|latest|newest|new releases?|this year|last year)\b/.test(rest)) {
    it.yearFrom = year - 2;
    it.decade = "recent years";
    it.signals++;
    eat(/\b(recent|latest|newest|new releases?|this year|last year)\b/);
  } else if (/\b(classic|classics|vintage|old school|old-school|golden age)\b/.test(rest)) {
    it.yearTo = 1989;
    it.decade = "the classics";
    it.signals++;
    eat(/\b(classic|classics|vintage|old school|old-school|golden age)\b/);
  }

  for (const [word, code] of Object.entries(LANG_WORDS)) {
    if (new RegExp(`\\b${word}\\b`).test(rest)) {
      it.language = code;
      it.languageName = LANGUAGES.find((l) => l.code === code)?.name;
      it.signals++;
      eat(new RegExp(`\\b${word}\\b`));
      break;
    }
  }

  if (/\b(best|top rated|highly rated|masterpiece|masterpieces|award|oscar|acclaimed)\b/.test(rest)) { it.best = true; it.minRating = 7.5; it.signals++; eat(/\b(best|top rated|highly rated|masterpieces?|award|oscar|acclaimed)\b/); }
  if (/\b(hidden gems?|underrated|overlooked|lesser known|under the radar)\b/.test(rest)) { it.gem = true; it.minRating = 7; it.signals++; eat(/\b(hidden gems?|underrated|overlooked|lesser known|under the radar)\b/); }
  if (/\b(short|quick|under 90|under 100|under two hours|not too long)\b/.test(rest)) { it.runtimeLte = 100; it.labels.push("short"); it.signals++; eat(/\b(short|quick|under 90|under 100|under two hours|not too long)\b/); }
  if (/\b(long|lengthy|over 2 hours|three hours|binge)\b/.test(rest)) { it.runtimeGte = 140; it.labels.push("long"); it.signals++; eat(/\b(long|lengthy|over 2 hours|three hours|binge)\b/); }

  // Whatever is left may be a theme such as "heist", "dinosaurs" or "football". Those go to TMDB's keyword search.
  const words = rest.split(" ").filter((w) => w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w));
  if (words.length) {
    it.keywordPhrases.push(words.slice(0, 3).join(" "));
    if (words.length > 1) it.keywordPhrases.push(words[0]);
  }
  return it;
}

const asList = (p: Promise<MovieResponse>) => p.then((r) => r.results).catch(() => [] as Movie[]);

async function keywordId(phrases: string[]): Promise<{ id: number; name: string } | null> {
  for (const phrase of phrases) {
    try {
      const data = await tmdb<{ results: { id: number; name: string }[] }>("/search/keyword", { query: phrase }, 86400);
      if (data.results[0]) return data.results[0];
    } catch {
      /* try the next phrase */
    }
  }
  return null;
}

const matches = (m: Movie, it: Intent) => {
  const y = m.release_date ? Number(m.release_date.slice(0, 4)) : 0;
  if (it.yearFrom && y < it.yearFrom) return false;
  if (it.yearTo && y > it.yearTo) return false;
  if (it.language && m.original_language !== it.language) return false;
  if (it.minRating && m.vote_average < it.minRating) return false;
  if (it.without.some((g) => m.genre_ids.includes(g))) return false;
  if (it.genres.length && !it.genres.some((g) => m.genre_ids.includes(g))) return false;
  return true;
};

export async function suggest(message: string, taste: TasteItem[], exclude: number[]): Promise<SuggestResult> {
  const it = parse(message);
  const seen = new Set(exclude);
  const pools: { movies: Movie[]; source?: string }[] = [];
  let likeMissing = false;
  let theme: string | undefined;

  if (it.likeTitle) {
    const base = await findMovie(it.likeTitle).catch(() => null);
    if (base) {
      const [rec, sim] = await Promise.all([asList(tmdb(`/movie/${base.id}/recommendations`)), asList(tmdb(`/movie/${base.id}/similar`))]);
      seen.add(base.id);
      pools.push({ movies: [...rec, ...sim].filter((m) => matches(m, { ...it, minRating: it.minRating })), source: `Similar to ${base.title}` });
    } else {
      likeMissing = true;
    }
  }

  const open = /\b(surprise me|anything|random|whatever|you choose|pick for me)\b/i.test(message);
  const hasFilters = !open && (it.genres.length || it.moodGenres.length || it.yearFrom || it.yearTo || it.language || it.best || it.gem || it.runtimeLte || it.runtimeGte || it.keywordPhrases.length);
  const hardFilters = it.genres.length || it.moodGenres.length || it.yearFrom || it.yearTo || it.language || it.best || it.gem || it.runtimeLte || it.runtimeGte;

  if (!it.likeTitle && taste.length && !hardFilters) {
    const lists = await Promise.all(taste.slice(0, 2).map((t) => asList(tmdb(`/movie/${t.id}/recommendations`))));
    lists.forEach((movies, i) => pools.push({ movies, source: `Because you saved ${taste[i].title}` }));
  }

  if (hasFilters || (!pools.length && !it.likeTitle)) {
    const kw = it.keywordPhrases.length && !it.genres.length && !it.moodGenres.length ? await keywordId(it.keywordPhrases) : null;
    const recent = it.yearFrom && it.yearFrom >= new Date().getFullYear() - 2;
    const run = async (level: number) => {
      // Level 0 is the exact request. Each step after it loosens one rule, so a picky mix still returns something useful.
      const useKw = kw && level === 0;
      const genreSep = level >= 2 ? "|" : ",";
      const genres = it.genres.length ? it.genres.join(genreSep) : it.moodGenres.join("|");
      const strictRating = level < 2 ? it.minRating : it.minRating ? Math.min(it.minRating, 7) : undefined;
      const params = {
        include_adult: "false",
        sort_by: it.best || it.gem ? "vote_average.desc" : "popularity.desc",
        with_genres: level >= 4 && !genres ? undefined : genres || undefined,
        without_genres: it.without.length ? it.without.join(",") : undefined,
        with_keywords: useKw ? String(kw.id) : undefined,
        with_original_language: it.language,
        "primary_release_date.gte": level < 3 && it.yearFrom ? `${it.yearFrom}-01-01` : level >= 3 && it.yearFrom ? `${it.yearFrom}-01-01` : undefined,
        "primary_release_date.lte": it.yearTo ? `${it.yearTo}-12-31` : undefined,
        "vote_average.gte": level >= 3 ? undefined : strictRating,
        "vote_count.gte": level >= 3 ? 30 : it.best ? 800 : it.gem ? 150 : recent ? 40 : 150,
        "vote_count.lte": it.gem && level < 3 ? 3000 : undefined,
        "with_runtime.lte": level >= 4 ? undefined : it.runtimeLte,
        "with_runtime.gte": level >= 4 ? undefined : it.runtimeGte,
      };
      const [p1, p2] = await Promise.all([asList(tmdb("/discover/movie", { ...params, page: 1 })), asList(tmdb("/discover/movie", { ...params, page: 2 }))]);
      return { movies: [...p1, ...p2], useKw };
    };
    let found = { movies: [] as Movie[], useKw: false };
    for (let level = 0; level <= 4; level++) {
      if (level === 1 && !kw) continue;
      found = await run(level);
      if (found.movies.filter((m) => m.poster_path && !seen.has(m.id)).length >= 6) break;
    }
    if (found.useKw && kw) theme = kw.name;
    let movies = found.movies;
    // Nothing matched at all, so search the leftover words as a title instead.
    if (!movies.length && it.keywordPhrases[0]) movies = await asList(tmdb("/search/movie", { query: it.keywordPhrases[0], include_adult: "false" }));
    pools.push({ movies });
  }

  if (!pools.some((p) => p.movies.length)) {
    pools.push({ movies: await asList(tmdb("/movie/popular", { include_adult: "false" })) });
  }

  // Take turns between pools so "like X" and "because you saved Y" both show up.
  const picks: Pick[] = [];
  const used = new Set<number>();
  const take = (movie: Movie, source?: string) => {
    if (used.has(movie.id) || seen.has(movie.id) || !movie.poster_path || picks.length >= 8) return;
    used.add(movie.id);
    const genres = (it.genres.length ? movie.genre_ids.filter((g) => it.genres.includes(g)) : movie.genre_ids).slice(0, 2).map((g) => genreName(g)).filter(Boolean).join(" and ");
    const year = movie.release_date?.slice(0, 4);
    const lead = source ?? (theme ? `About ${theme}` : genres || "Popular right now");
    picks.push({ movie, reason: `${lead}. Rated ${movie.vote_average.toFixed(1)} out of 10${year ? `, from ${year}` : ""}.` });
  };
  for (let i = 0; picks.length < 8 && i < 20; i++) for (const p of pools) if (p.movies[i]) take(p.movies[i], p.source);

  const parts = [...new Set([...it.labels, ...(theme ? [theme] : [])])];
  const bits = [parts.length ? parts.join(", ") : "popular", it.languageName, it.decade ? `from ${it.decade}` : undefined].filter(Boolean);
  const reply = picks.length === 0
    ? "I could not find a match for that. Try a genre, a mood, a decade or a movie you liked."
    : likeMissing
      ? `I could not find "${it.likeTitle}", so here are picks from the rest of your request.`
      : !it.signals && !theme && !taste.length
        ? "I did not catch a genre or mood, so here are popular picks. Try words like funny, sci-fi, 90s or like Inception."
        : `Here are ${bits.join(" ")} picks${it.likeTitle && !likeMissing ? ` like ${it.likeTitle}` : ""}.`;

  const first = picks[0]?.movie.title;
  const follow = [
    !it.best ? "Only highly rated ones" : null,
    !it.yearFrom && !it.yearTo ? "Newer ones" : null,
    !it.runtimeLte ? "Something shorter" : null,
    first ? `More like ${first}` : null,
  ].filter((f): f is string => !!f).slice(0, 3);

  return { reply, picks, followUps: follow };
}
