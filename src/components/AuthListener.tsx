"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { ensureProfile, toAuthUser, useAuth } from "@/lib/auth";
import { firebase } from "@/lib/firebase";
import { useLibrary } from "@/lib/stores";
import type { Role } from "@/lib/roles";
import type { MovieSummary } from "@/lib/types";

const union = (a: MovieSummary[], b: MovieSummary[]) => {
  const seen = new Set<number>();
  return [...a, ...b].filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
};
const sameIds = (a: MovieSummary[], b: MovieSummary[]) => a.length === b.length && a.every((m, i) => m.id === b[i].id);

// Watches the sign-in state, keeps the profile role up to date, and syncs the watchlist and favorites to Firestore.
export default function AuthListener() {
  useEffect(() => {
    const fb = firebase();
    if (!fb) {
      useAuth.getState().set({ ready: true });
      return;
    }
    let stopProfile: (() => void) | undefined;
    let stopLibrary: (() => void) | undefined;
    let stopStore: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stopAll = () => {
      stopProfile?.(); stopLibrary?.(); stopStore?.();
      clearTimeout(timer);
      stopProfile = stopLibrary = stopStore = undefined;
    };

    const off = onAuthStateChanged(fb.auth, (u) => {
      stopAll();
      if (!u) {
        useAuth.getState().set({ ready: true, user: null, storedRole: "user" });
        return;
      }
      const user = toAuthUser(u);
      useAuth.getState().set({ ready: true, user });
      if (!user.verified) return; // unverified accounts get no data access until the email is confirmed

      void ensureProfile(u);
      stopProfile = onSnapshot(doc(fb.db, "users", u.uid), (snap) => {
        const role = (snap.data()?.role as Role | undefined) ?? "user";
        useAuth.getState().set({ storedRole: role });
      }, () => undefined);

      // Library sync: the first snapshot merges what is on this device with the account, later ones follow other devices.
      const ref = doc(fb.db, "users", u.uid, "library", "main");
      let first = true;
      let applying = false;
      stopLibrary = onSnapshot(ref, (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const remote = snap.data() as { watchlist?: MovieSummary[]; favorites?: MovieSummary[]; watched?: MovieSummary[]; hidden?: MovieSummary[] } | undefined;
        const local = useLibrary.getState();
        const watchlist = first ? union(local.watchlist, remote?.watchlist ?? []) : remote?.watchlist ?? [];
        const favorites = first ? union(local.favorites, remote?.favorites ?? []) : remote?.favorites ?? [];
        const watched = first ? union(local.watched, remote?.watched ?? []) : remote?.watched ?? [];
        const hidden = first ? union(local.hidden, remote?.hidden ?? []) : remote?.hidden ?? [];
        applying = true;
        useLibrary.setState({ watchlist, favorites, watched, hidden });
        applying = false;
        if (first && (!remote || !sameIds(watchlist, remote.watchlist ?? []) || !sameIds(favorites, remote.favorites ?? []) || !sameIds(watched, remote.watched ?? []) || !sameIds(hidden, remote.hidden ?? []))) {
          void setDoc(ref, { watchlist, favorites, watched, hidden }).catch(() => undefined);
        }
        first = false;
      }, () => undefined);

      // Local changes are written after a short pause, so a burst of taps is one write.
      stopStore = useLibrary.subscribe((s, prev) => {
        if (applying || first || (s.watchlist === prev.watchlist && s.favorites === prev.favorites && s.watched === prev.watched && s.hidden === prev.hidden)) return;
        clearTimeout(timer);
        timer = setTimeout(() => void setDoc(ref, { watchlist: s.watchlist, favorites: s.favorites, watched: s.watched, hidden: s.hidden }).catch(() => undefined), 1200);
      });
    });

    return () => { off(); stopAll(); };
  }, []);

  return null;
}
