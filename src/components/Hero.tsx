import Link from "next/link";
import { Button } from "@/components/ui/button";
import { truncate } from "@/lib/format";
import { toSummary, type Movie } from "@/lib/types";
import Poster from "./Poster";
import WatchlistButton from "./WatchlistButton";
import HelpMeChooseButton from "./HelpMeChooseButton";
import { movieHref } from "@/lib/slug";

export default function Hero({ movie }: { movie: Movie }) {
  return (
    <section className="relative h-[80svh] min-h-[460px] w-full overflow-hidden bg-neutral-900 md:h-[88svh] min-[2400px]:h-[75svh]" aria-label="Featured film">
      {/* The poster art keeps its heads and faces in the upper third, so the crop is anchored near the top. */}
      <Poster path={movie.backdrop_path} alt="" sizes="100vw" priority className="object-[50%_18%]" />
      {/* Dark scrim keeps the text readable without washing the picture out; only the very bottom fades into the page. */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/35 md:bg-gradient-to-r md:from-black/75 md:via-black/30 md:to-black/10" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent md:h-32" />

      <div className="absolute inset-0 flex items-end pb-20 md:items-center md:pb-0">
        <div className="animate-fade-in px-4 sm:px-6 md:px-12">
          <div className="max-w-2xl space-y-3 text-white md:space-y-4 min-[2400px]:max-w-4xl">
            <div className="inline-block rounded bg-white/90 px-3 py-1 text-xs font-medium uppercase tracking-wider text-black">Featured Film</div>
            <h1 className="text-balance text-3xl font-bold drop-shadow-md sm:text-4xl md:text-5xl lg:text-6xl min-[2400px]:text-7xl">{movie.title}</h1>
            <p className="max-w-xl text-sm text-white/85 drop-shadow md:text-base min-[2400px]:max-w-3xl min-[2400px]:text-xl">{truncate(movie.overview, 220)}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg" className="bg-white text-black hover:bg-white/90">
                <Link href={movieHref(movie)}>More Details</Link>
              </Button>
              <WatchlistButton movie={toSummary(movie)} kind="watchlist" variant="full" className="border-white/40 bg-white/15 text-white backdrop-blur hover:bg-white/25 hover:text-white" />
              <HelpMeChooseButton className="border-white/40 bg-white/15 text-white backdrop-blur hover:bg-white/25 hover:text-white" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
