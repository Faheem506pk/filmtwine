import Link from "next/link";
import { Button } from "@/components/ui/button";
import { truncate } from "@/lib/format";
import { toSummary, type Movie } from "@/lib/types";
import Poster from "./Poster";
import WatchlistButton from "./WatchlistButton";

export default function Hero({ movie }: { movie: Movie }) {
  return (
    <section className="relative h-[75svh] min-h-[460px] w-full overflow-hidden md:h-[85svh] min-[2400px]:h-[75svh]" aria-label="Featured film">
      <div className="absolute inset-0 bg-muted/50">
        <Poster path={movie.backdrop_path} alt="" sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/30 to-transparent max-md:hidden" />
      </div>
      <div className="absolute inset-0 flex items-end md:items-center">
        <div className="animate-fade-in px-4 pb-12 sm:px-6 md:px-12 md:pb-0">
          <div className="max-w-2xl space-y-3 md:space-y-4 min-[2400px]:max-w-4xl">
            <div className="inline-block rounded bg-primary/90 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary-foreground">Featured Film</div>
            <h1 className="text-balance text-3xl font-bold drop-shadow-sm sm:text-4xl md:text-5xl lg:text-6xl min-[2400px]:text-7xl">{movie.title}</h1>
            <p className="max-w-xl text-sm text-foreground/80 md:text-base min-[2400px]:max-w-3xl min-[2400px]:text-xl">{truncate(movie.overview, 220)}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg">
                <Link href={`/movie/${movie.id}`}>More Details</Link>
              </Button>
              <WatchlistButton movie={toSummary(movie)} kind="watchlist" variant="full" className="bg-background/70 backdrop-blur" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
