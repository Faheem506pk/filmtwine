import { toSummary, type Movie } from "@/lib/types";
import MovieCard from "./MovieCard";

export default function MovieGrid({ movies, emptyTitle = "No movies found", emptyText = "Try adjusting your search or filters." }: { movies: Movie[]; emptyTitle?: string; emptyText?: string }) {
  if (movies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <h3 className="mb-2 text-xl font-medium">{emptyTitle}</h3>
        <p className="text-muted-foreground">{emptyText}</p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 md:gap-6 xl:grid-cols-5 min-[1800px]:grid-cols-6 min-[2400px]:grid-cols-8">
      {movies.map((m, i) => (
        <li key={m.id}>
          <MovieCard movie={toSummary(m)} priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}
