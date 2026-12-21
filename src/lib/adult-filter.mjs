// Filmtwine shows no adult films. TMDB's own adult flag is the first filter, and TMDB queries ask for include_adult=false.
// This second filter reads the title and description for clearly explicit terms, because the flag can be missing on some entries.
// It is deliberately narrow: words like "naked" or "lust" appear in many ordinary films. It leans toward removing too much
// rather than too little, so a few ordinary films that mention the porn industry or erotica in their summary are removed too.
const BLOCK = /\b(porn|porno|pornograph\w*|hentai|softcore|hardcore sex|adult film|adult video|sexploitation|erotic\w*|bdsm|fetish\w*|orgy|orgies|camgirl|kamasutra)\b/i;

export const looksAdult = (title = "", overview = "") => BLOCK.test(`${title} ${overview}`);

/** A movie object from TMDB (list item or details). */
export const isAdultMovie = (m) => !!m && (m.adult === true || looksAdult(m.title, m.overview));
