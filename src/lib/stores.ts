"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { get, set, del } from "idb-keyval";
import type { MovieSummary } from "./types";

// IndexedDB storage for zustand. It is async and not limited to ~5 MB like localStorage, so a long
// watchlist never blocks the page. Falls back to memory when IndexedDB is blocked (private windows).
const idbStorage: StateStorage = {
  getItem: async (name) => {
    try {
      return (await get<string>(name)) ?? null;
    } catch {
      return null;
    }
  },
  setItem: async (name, value) => {
    try {
      await set(name, value);
    } catch {
      /* storage blocked, keep working in memory */
    }
  },
  removeItem: async (name) => {
    try {
      await del(name);
    } catch {
      /* ignore */
    }
  },
};

interface LibraryState {
  watchlist: MovieSummary[];
  favorites: MovieSummary[];
  /** Movies the person has already seen, and movies they never want to see again. Both are left out of every suggestion. */
  watched: MovieSummary[];
  hidden: MovieSummary[];
  hydrated: boolean;
  toggleWatchlist: (m: MovieSummary) => void;
  toggleFavorite: (m: MovieSummary) => void;
  toggleWatched: (m: MovieSummary) => void;
  toggleHidden: (m: MovieSummary) => void;
  clear: (list: "watchlist" | "favorites" | "watched" | "hidden") => void;
}

const flip = (list: MovieSummary[], m: MovieSummary) =>
  list.some((x) => x.id === m.id) ? list.filter((x) => x.id !== m.id) : [m, ...list];

export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      watchlist: [],
      favorites: [],
      watched: [],
      hidden: [],
      hydrated: false,
      toggleWatchlist: (m) => set((s) => ({ watchlist: flip(s.watchlist, m) })),
      toggleFavorite: (m) => set((s) => ({ favorites: flip(s.favorites, m) })),
      // Marking a movie as seen or hidden also takes it off the watchlist, since it is no longer something to watch.
      toggleWatched: (m) => set((s) => ({ watched: flip(s.watched, m), watchlist: s.watchlist.filter((x) => x.id !== m.id) })),
      toggleHidden: (m) => set((s) => ({ hidden: flip(s.hidden, m), watchlist: s.watchlist.filter((x) => x.id !== m.id) })),
      clear: (list) => set({ [list]: [] } as Partial<LibraryState>),
    }),
    {
      name: "cinematic-vistas-library",
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ watchlist: s.watchlist, favorites: s.favorites, watched: s.watched, hidden: s.hidden }),
      onRehydrateStorage: () => () => useLibrary.setState({ hydrated: true }),
    }
  )
);

interface UiState {
  searchOpen: boolean;
  menuOpen: boolean;
  pickerOpen: boolean;
  setPickerOpen: (v: boolean) => void;
  setSearchOpen: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
}

export const useUi = create<UiState>()((set) => ({
  searchOpen: false,
  pickerOpen: false,
  setPickerOpen: (pickerOpen) => set({ pickerOpen, searchOpen: false, menuOpen: false }),
  menuOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen, menuOpen: false }),
  setMenuOpen: (menuOpen) => set({ menuOpen, searchOpen: false }),
}));

// When saved movies were last refreshed from the server, so the app only syncs when it is actually due.
interface SyncState {
  lastSyncAt: number;
  syncing: boolean;
  hydrated: boolean;
  setSyncing: (v: boolean) => void;
  markSynced: () => void;
}

export const useSync = create<SyncState>()(
  persist(
    (set) => ({
      lastSyncAt: 0,
      syncing: false,
      hydrated: false,
      setSyncing: (syncing) => set({ syncing }),
      markSynced: () => set({ lastSyncAt: Date.now(), syncing: false }),
    }),
    {
      name: "filmtwine-sync",
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ lastSyncAt: s.lastSyncAt }),
      onRehydrateStorage: () => () => useSync.setState({ hydrated: true }),
    }
  )
);

/** Replaces saved movie details (rating, poster) with fresh ones, keeping the order and anything not returned. */
export const refreshSaved = (fresh: MovieSummary[]) =>
  useLibrary.setState((s) => {
    const byId = new Map(fresh.map((m) => [m.id, m]));
    const merge = (list: MovieSummary[]) => list.map((m) => byId.get(m.id) ?? m);
    return { watchlist: merge(s.watchlist), favorites: merge(s.favorites), watched: merge(s.watched), hidden: merge(s.hidden) };
  });
