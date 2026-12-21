"use client";

import { Bookmark, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useLibrary } from "@/lib/stores";
import { toSummary, type Movie, type MovieSummary } from "@/lib/types";

interface Props {
  movie: Movie | MovieSummary;
  kind: "watchlist" | "favorites";
  variant?: "icon" | "full";
  className?: string;
}

export default function WatchlistButton({ movie, kind, variant = "icon", className }: Props) {
  const saved = useLibrary((s) => s[kind].some((m) => m.id === movie.id));
  const toggle = useLibrary((s) => (kind === "watchlist" ? s.toggleWatchlist : s.toggleFavorite));
  const Icon = kind === "watchlist" ? Bookmark : Heart;
  const label =
    kind === "watchlist" ? (saved ? "Remove from watchlist" : "Add to watchlist") : saved ? "Remove from favorites" : "Add to favorites";

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(toSummary(movie));
  };

  if (variant === "full") {
    return (
      <Button type="button" variant="outline" size="lg" onClick={onClick} aria-pressed={saved} className={cn("gap-2", className)}>
        <Icon className={cn("h-4 w-4", saved && "fill-current")} />
        {kind === "watchlist" ? (saved ? "In watchlist" : "Watchlist") : saved ? "Favorited" : "Favorite"}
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
      <Icon className={cn("h-4 w-4", saved && "fill-current text-amber-400")} />
    </button>
  );
}
