import Link from "next/link";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { yearOf } from "@/lib/format";
import type { MovieSummary } from "@/lib/types";
import Poster from "./Poster";
import WatchlistButton from "./WatchlistButton";
import { movieHref } from "@/lib/slug";

interface Props {
  movie: MovieSummary;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export default function MovieCard({ movie, className, sizes = "(min-width: 1280px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw", priority }: Props) {
  const year = yearOf(movie.release_date);
  return (
    <div className={cn("group relative overflow-hidden rounded-lg bg-muted/30", className)}>
      <Link href={movieHref(movie)} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`${movie.title}${year ? ` (${year})` : ""}`}>
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-muted/50">
          <Poster path={movie.poster_path} alt={movie.title} sizes={sizes} priority={priority} className="transition-transform duration-500 group-hover:scale-105" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100 max-md:from-black/75 max-md:via-transparent">
          <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4">
            {movie.vote_average > 0 && (
              <div className="mb-1 flex items-center space-x-1 text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                <span className="text-xs font-medium">{movie.vote_average.toFixed(1)}</span>
              </div>
            )}
            <h3 className="line-clamp-2 text-sm font-medium text-white md:text-base">{movie.title}</h3>
            {year ? <p className="mt-0.5 text-xs text-white/70">{year}</p> : null}
          </div>
        </div>
      </Link>
      <div className="absolute right-2 top-2 flex flex-col gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100">
        <WatchlistButton movie={movie} kind="watchlist" />
        <WatchlistButton movie={movie} kind="favorites" />
      </div>
    </div>
  );
}
