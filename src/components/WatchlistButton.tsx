"use client";

import { Bookmark, Eye, EyeOff, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useLibrary } from "@/lib/stores";
import { toSummary, type Movie, type MovieSummary } from "@/lib/types";

type Kind = "watchlist" | "favorites" | "watched" | "hidden";

interface Props {
  movie: Movie | MovieSummary;
  kind: Kind;
  variant?: "icon" | "full";
  className?: string;
}

const ICON = { watchlist: Bookmark, favorites: Heart, watched: Eye, hidden: EyeOff } as const;
const TEXT: Record<Kind, [string, string, string, string]> = {
  // [add label, remove label, short text when off, short text when on]
  watchlist: ["Add to watchlist", "Remove from watchlist", "Watchlist", "In watchlist"],
  favorites: ["Add to favorites", "Remove from favorites", "Favorite", "Favorited"],
  watched: ["Mark as watched", "Mark as not watched", "Seen it", "Watched"],
  hidden: ["Hide this movie from suggestions", "Show this movie in suggestions again", "Not interested", "Hidden"],
};

export default function WatchlistButton({ movie, kind, variant = "icon", className }: Props) {
  const saved = useLibrary((s) => s[kind].some((m) => m.id === movie.id));
  const toggle = useLibrary((s) => ({ watchlist: s.toggleWatchlist, favorites: s.toggleFavorite, watched: s.toggleWatched, hidden: s.toggleHidden })[kind]);
  const Icon = ICON[kind];
  const [add, remove, off, on] = TEXT[kind];
  const label = saved ? remove : add;

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(toSummary(movie));
  };

  if (variant === "full") {
    return (
      <Button type="button" variant="outline" size="lg" onClick={onClick} aria-pressed={saved} className={cn("gap-2", className)}>
        <Icon className={cn("h-4 w-4", saved && kind !== "hidden" && "fill-current")} />
        {saved ? on : off}
      </Button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={`${label}: ${movie.title}`}
      title={label}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white",
        className
      )}
    >
      <Icon className={cn("h-4 w-4", saved && (kind === "watchlist" || kind === "favorites") && "fill-current text-amber-400", saved && kind === "watched" && "text-emerald-400")} />
    </button>
  );
}
