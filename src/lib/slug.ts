// Movie addresses carry the title: /movie/27205-inception. The number still finds the movie, the words help people and search.
export const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

export const movieSlug = (m: { id: number; title: string }) => {
  const s = slugify(m.title);
  return s ? `${m.id}-${s}` : String(m.id);
};

export const movieHref = (m: { id: number; title: string }) => `/movie/${movieSlug(m)}`;

/** Reads the movie number from "27205-inception" or "27205". */
export const movieIdFrom = (param: string) => param.match(/^(\d{1,9})(?:-.*)?$/)?.[1] ?? null;
