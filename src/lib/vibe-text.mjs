// The text the vibe model reads for each movie. The build script and the browser must use exactly this, or the
// numbers prepared ahead of time would not line up with the numbers made for a visitor's question.
export const GENRE_NAMES = { 28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Science Fiction", 53: "Thriller", 10752: "War", 37: "Western" };

// Plot summaries say what happens, not how a film feels. These short phrases add the usual feel of each genre.
export const FEEL = {
  35: "funny, light, cheerful, feel-good", 10751: "warm, gentle, heartwarming, cozy, family", 10749: "romantic, tender, warm, emotional",
  16: "colorful, playful, imaginative", 18: "emotional, serious, moving", 53: "tense, suspenseful, edge of your seat", 27: "scary, dark, frightening, creepy",
  878: "futuristic, mind-bending, big ideas", 12: "exciting, epic, adventurous", 9648: "puzzling, mysterious, twisty", 14: "magical, dreamlike, wonder",
  80: "gritty, dark, tense", 28: "fast, loud, intense", 99: "real, informative", 36: "serious, grand, historical", 10402: "musical, uplifting", 10752: "grim, intense, heavy", 37: "dusty, rugged, slow-burning",
};

export const VIBE_MODEL = "Xenova/all-MiniLM-L6-v2";
export const VIBE_DIM = 384;

export function vibeText(m) {
  const ids = m.genre_ids ?? [];
  const feel = [...new Set(ids.map((g) => FEEL[g]).filter(Boolean))].join(", ");
  const names = ids.map((g) => GENRE_NAMES[g]).filter(Boolean).join(", ");
  return `${m.title}. Feels ${feel}. ${names}. ${m.overview}`.slice(0, 700);
}
