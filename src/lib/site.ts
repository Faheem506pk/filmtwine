export const SITE_NAME = "Cinematic Vistas";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://cinematic-vistas.vercel.app").replace(/\/$/, "");
export const SITE_DESCRIPTION =
  "Discover trending, top rated and upcoming movies. Filter by genre, year and rating, watch trailers, and save films to your watchlist.";
export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
