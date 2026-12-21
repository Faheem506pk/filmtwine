"use client";

import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { AdminHeader } from "@/components/admin/AdminShell";
import { useAdminUsers } from "@/lib/admin-data";
import { roleOf, useAuth } from "@/lib/auth";
import { ROLE_INFO, ROLE_LABEL, type Role } from "@/lib/roles";

const PERMISSIONS: { label: string; roles: Role[] }[] = [
  { label: "Open the admin dashboard", roles: ["superadmin", "admin", "support"] },
  { label: "See every user", roles: ["superadmin", "admin", "support"] },
  { label: "Write customer notes", roles: ["superadmin", "admin", "support"] },
  { label: "Change customer status and tags", roles: ["superadmin", "admin", "support"] },
  { label: "Change roles", roles: ["superadmin"] },
  { label: "Edit or delete any user", roles: ["superadmin"] },
];
const COLUMNS: Role[] = ["superadmin", "admin", "support", "user"];

export default function RolesPage() {
  const { user, storedRole } = useAuth();
  const { users, loading } = useAdminUsers();
  const staff = users.filter((u) => u.role !== "user");

  if (roleOf(user, storedRole) !== "superadmin") {
    return (<><AdminHeader title="Roles" /><p className="mx-4 rounded-2xl bg-white p-6 sm:mx-[30px]">Only the superadmin can manage roles.</p></>);
  }

  return (
    <>
      <AdminHeader title="Roles" />
      <div className="space-y-[30px] px-4 pb-10 sm:px-[30px]">
        <section className="overflow-x-auto rounded-2xl bg-white p-6" aria-labelledby="matrix">
          <h2 id="matrix" className="mb-4 text-xl font-bold">What each role can do</h2>
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead><tr className="border-b border-neutral-800"><th scope="col" className="py-4 pr-8 font-semibold">Permission</th>{COLUMNS.map((r) => <th key={r} scope="col" className="px-4 py-4 text-center font-semibold">{ROLE_LABEL[r]}</th>)}</tr></thead>
            <tbody>
              {PERMISSIONS.map((p) => (
                <tr key={p.label} className="border-b border-neutral-100">
                  <th scope="row" className="py-4 pr-8 font-normal">{p.label}</th>
                  {COLUMNS.map((r) => <td key={r} className="px-4 py-4 text-center">{p.roles.includes(r) ? <Check className="mx-auto h-5 w-5 text-emerald-600" aria-label="Allowed" /> : <Minus className="mx-auto h-5 w-5 text-neutral-300" aria-label="Not allowed" />}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-6 space-y-1 text-sm text-neutral-500">{COLUMNS.map((r) => <li key={r}><strong className="text-neutral-800">{ROLE_LABEL[r]}:</strong> {ROLE_INFO[r]}</li>)}</ul>
        </section>
        <section className="rounded-2xl bg-white p-6" aria-labelledby="team">
          <div className="mb-4 flex items-center justify-between"><h2 id="team" className="text-xl font-bold">Team</h2><Link href="/admin/users" className="inline-flex h-12 items-center rounded-full bg-[var(--brand)] px-6 font-bold text-white">Manage users</Link></div>
          {loading ? <div className="h-10 animate-pulse rounded bg-neutral-100" /> : staff.length === 0 ? <p className="text-neutral-500">No team members yet. Open a user in Users and change their role.</p> : (
            <ul className="divide-y">{staff.map((u) => <li key={u.uid} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate font-medium">{u.name}</p><p className="truncate text-sm text-neutral-500">{u.email}</p></div><span className="flex-shrink-0 text-sm font-semibold">{ROLE_LABEL[u.role]}</span></li>)}</ul>
          )}
        </section>
      </div>
    </>
  );
}
