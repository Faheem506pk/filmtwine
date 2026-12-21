"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import MovieCard from "@/components/MovieCard";
import { syncSaved } from "@/components/AutoSync";
import { useLibrary, useSync } from "@/lib/stores";
import { cn } from "@/lib/utils";

export default function WatchlistPage() {
  const [tab, setTab] = useState<"watchlist" | "favorites" | "watched" | "hidden">("watchlist");
  const hydrated = useLibrary((s) => s.hydrated);
  const list = useLibrary((s) => s[tab]);
  const watchlistCount = useLibrary((s) => s.watchlist.length);
  const favoritesCount = useLibrary((s) => s.favorites.length);
  const watchedCount = useLibrary((s) => s.watched.length);
  const hiddenCount = useLibrary((s) => s.hidden.length);
  const counts = { watchlist: watchlistCount, favorites: favoritesCount, watched: watchedCount, hidden: hiddenCount };
  const LABEL = { watchlist: "Watchlist", favorites: "Favorites", watched: "Watched", hidden: "Not interested" } as const;
  const EMPTY = { watchlist: ["Your watchlist is empty", "Use the bookmark on any movie to save it here."], favorites: ["No favorites yet", "Use the heart on any movie to save it here."], watched: ["Nothing marked as watched", "Mark movies you have seen. They will not be suggested again."], hidden: ["Nothing hidden", "Movies you mark as not interested will never be suggested."] } as const;
  const clear = useLibrary((s) => s.clear);
  const lastSyncAt = useSync((s) => s.lastSyncAt);
  const syncing = useSync((s) => s.syncing);
  const ago = !lastSyncAt ? "not yet" : Date.now() - lastSyncAt < 3_600_000 ? "less than an hour ago" : `${Math.floor((Date.now() - lastSyncAt) / 3_600_000)} hours ago`;

  return (
    <div className="px-4 pb-12 pt-24 sm:px-6 md:px-12 md:pt-28">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">My Library</h1>
          <p className="mt-1 text-sm text-muted-foreground">Saved on this device only. Ratings refresh by themselves once a day. Last updated {ago}.</p>
        </div>
        <div className="flex gap-2">
          {counts.watchlist + counts.favorites > 0 && (tab === "watchlist" || tab === "favorites") && <Button variant="outline" size="sm" disabled={syncing} onClick={() => void syncSaved(true)}>{syncing ? "Updating..." : "Refresh now"}</Button>}
          {list.length > 0 && <Button variant="outline" size="sm" onClick={() => clear(tab)}>Clear {LABEL[tab].toLowerCase()}</Button>}
        </div>
      </div>

      <div role="tablist" aria-label="Library" className="mb-8 flex gap-1 overflow-x-auto border-b sm:gap-2">
        {(["watchlist", "favorites", "watched", "hidden"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("-mb-px min-h-11 border-b-2 px-4 text-sm font-medium", tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {LABEL[t]} ({counts[t]})
          </button>
        ))}
      </div>

      {!hydrated ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-6 xl:grid-cols-5" aria-busy="true">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="shimmer aspect-[2/3] rounded-lg bg-muted/50" />)}
        </div>
      ) : list.length === 0 ? (
        <div className="py-16 text-center">
          <h2 className="mb-2 text-xl font-medium">{EMPTY[tab][0]}</h2>
          <p className="mb-6 text-muted-foreground">{EMPTY[tab][1]}</p>
          <Button asChild><Link href="/movies">Find movies</Link></Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-6 xl:grid-cols-5 min-[1800px]:grid-cols-6 min-[2400px]:grid-cols-8">
          {list.map((m) => (
            <li key={m.id} className="flex flex-col gap-2">
              <MovieCard movie={m} />
              {(tab === "watched" || tab === "hidden") && <button type="button" onClick={() => (tab === "watched" ? useLibrary.getState().toggleWatched(m) : useLibrary.getState().toggleHidden(m))} className="min-h-9 rounded-full border text-sm hover:bg-muted">{tab === "watched" ? "Not watched" : "Show again"}</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
