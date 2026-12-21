// Filmtwine shows no adult films. TMDB's own adult flag is the first filter, and TMDB queries ask for include_adult=false.
// But TMDB does not flag sex comedies and similar films, so this second filter reads the title and description.
//
// Titles are checked for anything about sex or erotica. Descriptions are checked for explicit words and phrases only:
// serious dramas that merely mention "sexuality" or "sexual abuse" are kept. The filter leans toward removing too much, so
// a few ordinary films that mention porn or nudity in their summary are removed too.
const TITLE = /\b(sex\w*|erotic\w*|porn\w*|nude\w*|nympho\w*|hentai|bdsm|fetish\w*|orgy|orgies|stripper\w*|escort|kinky|naughty|fifty shades)\b/i;
const BODY = /\b(sex|sexy|sex\s+(?:comedy|tape|scene|film|worker|life|drive|party|club|shop)\w*|erotic\w*|porn\w*|nude\w*|nudity|prostitut\w*|brothel|strip club|stripper\w*|orgasm\w*|virginity|fetish\w*|bdsm|hentai|softcore|adult film|adult video|sexploitation|orgy|orgies|camgirl|kamasutra)\b/i;

export const looksAdult = (title = "", overview = "") => TITLE.test(title) || BODY.test(overview);

/** A movie object from TMDB (list item or details). */
export const isAdultMovie = (m) => !!m && (m.adult === true || looksAdult(m.title, m.overview));
