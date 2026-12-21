export const SITE_NAME = "Filmtwine";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://filmtwine.vercel.app").replace(/\/$/, "");
export const SITE_DESCRIPTION =
  "Filmtwine suggests movies matched to your mood and taste. Filter by genre, year and rating, watch trailers, and save films to your watchlist.";
export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
