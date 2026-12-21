import { GENRES } from "./genres";
import { SITE_NAME, SITE_URL } from "./site";
import { movieHref } from "./slug";
import { getList } from "./tmdb";

// Plain-text guide for AI assistants (the llms.txt convention, https://llmstxt.org). Only facts that are already on the site.
const intro = () => [
  `# ${SITE_NAME}`,
  "",
  `> ${SITE_NAME} is a movie discovery website. It suggests films matched to a person's mood and taste, and lists trending, top rated, now playing and upcoming movies with trailers, cast, ratings and similar titles. Movie data and images come from TMDB.`,
  "",
  `Website: ${SITE_URL}`,
  "",
  "## What it does",
  "",
  "- Suggests movies from a plain sentence such as \"cozy feel-good movie\", \"best 90s action comedy\" or \"movies like Inception\".",
  "- Filters movies by genre, release year, minimum rating, language and sort order.",
  "- Shows a trailer, cast, director, rating and similar movies on every movie page.",
  "- Lets visitors save a watchlist and favorites on their own device. No account is needed.",
  "",
  "## Pages",
  "",
  `- [Home](${SITE_URL}/): trending, now playing, top rated and upcoming movies.`,
  `- [For You](${SITE_URL}/ask): describe what you feel like watching and get suggestions with a reason for each.`,
  `- [Movies](${SITE_URL}/movies): search and filter every movie.`,
  `- [Movie Genie](${SITE_URL}/genie): think of a movie, answer yes or no questions, and the genie guesses it.`,
  `- [About](${SITE_URL}/about)`,
  `- [Contact](${SITE_URL}/contact)`,
  "",
  "## How to link to results",
  "",
  `- Search by title: ${SITE_URL}/movies?q=inception`,
  `- Filter by genre id: ${SITE_URL}/movies?genre=878 (add more ids with commas)`,
  `- Other filters: year=2019, rating=7 (minimum), lang=ko, sort=vote_average.desc, page=2`,
  `- A single movie: ${SITE_URL}/movie/{tmdb_id}`,
  "",
  "## Genres",
  "",
  ...GENRES.map((g) => `- [${g.name}](${SITE_URL}/movies?genre=${g.id})`),
  "",
];

export async function buildLlmsTxt() {
  const [trending, top] = await Promise.all([getList("trending").catch(() => null), getList("top_rated").catch(() => null)]);
  const lines = (title: string, list: Awaited<ReturnType<typeof getList>> | null) =>
    list ? ["", `## ${title}`, "", ...list.results.slice(0, 15).map((m) => `- [${m.title}${m.release_date ? ` (${m.release_date.slice(0, 4)})` : ""}](${SITE_URL}${movieHref(m)}): rated ${m.vote_average.toFixed(1)} out of 10`)] : [];
  return [...intro(), ...lines("Trending this week", trending), ...lines("Top rated", top), "", "## Optional", "", `- [Sitemap](${SITE_URL}/sitemap.xml)`, ""].join("\n");
}

export async function buildLlmsFullTxt() {
  const lists = await Promise.all((["trending", "now_playing", "top_rated", "upcoming"] as const).map((k) => getList(k).catch(() => null)));
  const names = ["Trending this week", "Now playing", "Top rated", "Coming soon"];
  const body = lists.flatMap((l, i) =>
    l ? ["", `## ${names[i]}`, "", ...l.results.map((m) => `### ${m.title}${m.release_date ? ` (${m.release_date.slice(0, 4)})` : ""}\nURL: ${SITE_URL}${movieHref(m)}\nRating: ${m.vote_average.toFixed(1)} out of 10 from ${m.vote_count} votes\n${m.overview || ""}\n`)] : []
  );
  return [...intro(), ...body].join("\n");
}
