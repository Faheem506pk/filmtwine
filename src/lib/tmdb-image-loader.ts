// Maps the width next/image asks for to the closest size TMDB already serves, so no extra image
// optimisation is needed. src is a TMDB path such as "/abc.jpg", or a local file such as "/placeholder.svg".
export default function tmdbLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (src.startsWith("/placeholder") || src.startsWith("http")) return src;
  const size = width <= 92 ? "w92" : width <= 185 ? "w185" : width <= 342 ? "w342" : width <= 500 ? "w500" : width <= 780 ? "w780" : width <= 1280 ? "w1280" : "original";
  return `https://image.tmdb.org/t/p/${size}${src}`;
}
