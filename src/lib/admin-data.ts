"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, type Timestamp } from "firebase/firestore";
import { SUPERADMIN_EMAIL, firebase } from "./firebase";
import type { Role } from "./roles";

export const STATUSES = [
  { value: "new", label: "New", tone: "bg-sky-100 text-sky-800" },
  { value: "active", label: "Active", tone: "bg-emerald-100 text-emerald-800" },
  { value: "follow_up", label: "Follow up", tone: "bg-amber-100 text-amber-800" },
  { value: "vip", label: "VIP", tone: "bg-violet-100 text-violet-800" },
  { value: "blocked", label: "Blocked", tone: "bg-red-100 text-red-800" },
] as const;
export type Status = (typeof STATUSES)[number]["value"];

export interface Crm { status: Status; tags: string[]; notes: string }
export interface AdminUser {
  uid: string; name: string; email: string; photo: string | null; provider: string; verified: boolean;
  role: Role; createdAt: Date | null; lastLoginAt: Date | null; crm: Crm;
}

const toDate = (t: unknown) => (t && typeof (t as Timestamp).toDate === "function" ? (t as Timestamp).toDate() : null);
const blank: Crm = { status: "new", tags: [], notes: "" };

// One read of the users and one of the customer records. Firestore's own IndexedDB cache makes repeat visits instant.
export function useAdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const fb = firebase();
    if (!fb) return setLoading(false);
    setLoading(true);
    setError("");
    try {
      const [u, c] = await Promise.all([
        getDocs(query(collection(fb.db, "users"), orderBy("createdAt", "desc"), limit(1000))),
        getDocs(collection(fb.db, "crm")),
      ]);
      const crm = new Map(c.docs.map((d) => [d.id, d.data() as Partial<Crm>]));
      setUsers(
        u.docs.map((d) => {
          const x = d.data();
          const email = String(x.email ?? "").toLowerCase();
          const extra = crm.get(d.id);
          return {
            uid: d.id, name: x.displayName || email.split("@")[0], email, photo: x.photoURL ?? null, provider: x.provider ?? "email",
            verified: !!x.emailVerified, role: email === SUPERADMIN_EMAIL ? "superadmin" : ((x.role as Role) ?? "user"),
            createdAt: toDate(x.createdAt), lastLoginAt: toDate(x.lastLoginAt),
            crm: { status: extra?.status ?? blank.status, tags: extra?.tags ?? [], notes: extra?.notes ?? "" },
          } satisfies AdminUser;
        })
      );
    } catch {
      setError("Could not load users. Check that the Firestore rules are published and you have access.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => void load(), [load]);

  const saveCrm = async (uid: string, crm: Crm, by: string) => {
    const fb = firebase();
    if (!fb) return;
    await setDoc(doc(fb.db, "crm", uid), { ...crm, updatedBy: by, updatedAt: serverTimestamp() });
    setUsers((all) => all.map((u) => (u.uid === uid ? { ...u, crm } : u)));
  };

  const saveRole = async (uid: string, role: Role) => {
    const fb = firebase();
    if (!fb) return;
    await updateDoc(doc(fb.db, "users", uid), { role });
    setUsers((all) => all.map((u) => (u.uid === uid ? { ...u, role } : u)));
  };

  return { users, loading, error, reload: load, saveCrm, saveRole };
}
