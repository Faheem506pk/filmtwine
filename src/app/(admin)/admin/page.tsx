"use client";

import { AdminHeader } from "@/components/admin/AdminShell";
import { useAdminUsers } from "@/lib/admin-data";
import { ROLE_LABEL } from "@/lib/roles";

const day = 24 * 60 * 60 * 1000;
const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never");

export default function AdminDashboard() {
  const { users, loading, error } = useAdminUsers();
  const now = Date.now();
  const stats = [
    { label: "Total users", value: users.length },
    { label: "Verified emails", value: users.filter((u) => u.verified).length },
    { label: "New in 7 days", value: users.filter((u) => u.createdAt && now - u.createdAt.getTime() < 7 * day).length },
    { label: "Staff", value: users.filter((u) => u.role !== "user").length },
  ];
  const google = users.filter((u) => u.provider === "google").length;

  return (
    <>
      <AdminHeader title="Dashboard" />
      <div className="space-y-[30px] px-4 pb-10 sm:px-[30px]">
        {error && <p role="alert" className="rounded-2xl bg-white p-5 text-sm">{error}</p>}
        <div className="grid grid-cols-1 gap-[30px] sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white p-6">
              <p className="text-neutral-500">{s.label}</p>
              <p className="mt-2 text-4xl font-bold tabular-nums">{loading ? <span className="inline-block h-9 w-16 animate-pulse rounded bg-neutral-100" /> : s.value}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-[30px] xl:grid-cols-[2fr_1fr]">
          <section className="rounded-2xl bg-white p-6" aria-labelledby="recent">
            <h2 id="recent" className="mb-4 text-xl font-bold">Recent sign-ups</h2>
            {loading ? <div className="space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-10 animate-pulse rounded bg-neutral-100" />)}</div> : users.length === 0 ? <p className="text-neutral-500">No users yet. They appear here after they sign up and confirm their email.</p> : (
              <ul className="divide-y">
                {users.slice(0, 6).map((u) => (
                  <li key={u.uid} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0"><p className="truncate font-medium">{u.name}</p><p className="truncate text-sm text-neutral-500">{u.email}</p></div>
                    <span className="flex-shrink-0 text-sm text-neutral-500">{fmt(u.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-2xl bg-white p-6" aria-labelledby="mix">
            <h2 id="mix" className="mb-4 text-xl font-bold">Sign-in methods</h2>
            <dl className="space-y-3">
              <div className="flex justify-between"><dt className="text-neutral-500">Google</dt><dd className="font-semibold tabular-nums">{google}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-500">Email and password</dt><dd className="font-semibold tabular-nums">{users.length - google}</dd></div>
            </dl>
            <h2 className="mb-3 mt-8 text-xl font-bold">Roles</h2>
            <dl className="space-y-3">
              {(["superadmin", "admin", "support", "user"] as const).map((r) => (
                <div key={r} className="flex justify-between"><dt className="text-neutral-500">{ROLE_LABEL[r]}</dt><dd className="font-semibold tabular-nums">{users.filter((u) => u.role === r).length}</dd></div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
