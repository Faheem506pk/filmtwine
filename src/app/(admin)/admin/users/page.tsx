"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight, MoreHorizontal, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminHeader } from "@/components/admin/AdminShell";
import { STATUSES, useAdminUsers, type AdminUser, type Status } from "@/lib/admin-data";
import { roleOf, useAuth } from "@/lib/auth";
import { ROLE_INFO, ROLE_LABEL, type Role } from "@/lib/roles";

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never");
const SORTS = [
  { key: "created", label: "Creation" },
  { key: "name", label: "Name" },
  { key: "login", label: "Last login" },
] as const;
const ROLE_TONE: Record<Role, string> = { superadmin: "bg-violet-100 text-violet-800", admin: "bg-sky-100 text-sky-800", support: "bg-amber-100 text-amber-800", user: "bg-neutral-100 text-neutral-700" };

const Tag = ({ tone, children }: { tone: string; children: React.ReactNode }) => <span className={cn("inline-flex h-[26px] items-center rounded-full px-3 text-xs font-bold", tone)}>{children}</span>;
const statusOf = (s: Status) => STATUSES.find((x) => x.value === s)!;
const pill = "inline-flex h-12 items-center rounded-full border bg-white px-5 text-base";

export default function UsersPage() {
  const { user: me, storedRole } = useAuth();
  const myRole = roleOf(me, storedRole);
  const { users, loading, error, reload, saveCrm, saveRole } = useAdminUsers();

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("created");
  const [asc, setAsc] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => (roleFilter === "all" || u.role === roleFilter) && (statusFilter === "all" || u.crm.status === statusFilter) && (!q || `${u.name} ${u.email} ${u.crm.tags.join(" ")}`.toLowerCase().includes(q)));
    const key = (u: AdminUser) => (sort === "name" ? u.name.toLowerCase() : sort === "login" ? u.lastLoginAt?.getTime() ?? 0 : u.createdAt?.getTime() ?? 0);
    return [...list].sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * (asc ? 1 : -1));
  }, [users, search, sort, asc, roleFilter, statusFilter]);

  useEffect(() => setPage(1), [search, sort, asc, roleFilter, statusFilter, pageSize]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const slice = rows.slice((page - 1) * pageSize, page * pageSize);
  const current = users.find((u) => u.uid === selected) ?? null;

  const tools = (
    <>
      {searchOpen ? (
        <div className="flex h-12 w-64 items-center rounded-full border bg-white pl-5 pr-1">
          <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => !search && setSearchOpen(false)} placeholder="Search..." aria-label="Search users" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-neutral-400" />
          <button type="button" aria-label="Clear search" onClick={() => { setSearch(""); setSearchOpen(false); }} className="flex h-10 w-10 items-center justify-center text-neutral-500"><X className="h-5 w-5" /></button>
        </div>
      ) : (
        <button type="button" aria-label="Search" title="Search" onClick={() => setSearchOpen(true)} className="flex h-12 w-12 items-center justify-center rounded-full border bg-white"><Search className="h-5 w-5 text-neutral-500" /></button>
      )}
      <select aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | "all")} className={pill}>
        <option value="all">All roles</option>
        {(["superadmin", "admin", "support", "user"] as const).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
      </select>
      <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as Status | "all")} className={pill}>
        <option value="all">All statuses</option>
        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      <div className="relative">
        <div className={cn(pill, "gap-3 pr-2")}>
          <button type="button" onClick={() => setSortOpen(!sortOpen)} aria-expanded={sortOpen} className="flex items-center gap-1"><span className="text-neutral-500">Sort by:</span> <span className="font-medium">{SORTS.find((s) => s.key === sort)!.label}</span></button>
          <span className="h-6 w-px bg-neutral-200" />
          <button type="button" aria-label={asc ? "Ascending" : "Descending"} onClick={() => setAsc(!asc)} className="flex h-9 w-9 items-center justify-center"><ArrowUpDown className="h-4 w-4 text-neutral-500" /></button>
        </div>
        {sortOpen && (
          <ul className="absolute right-0 top-14 z-20 w-44 rounded-lg bg-white p-2 shadow-lg ring-1 ring-black/5">
            {SORTS.map((s) => <li key={s.key}><button type="button" onClick={() => { setSort(s.key); setSortOpen(false); }} className="flex h-10 w-full items-center rounded-md px-3 text-left hover:bg-neutral-100">{s.label}</button></li>)}
          </ul>
        )}
      </div>
    </>
  );

  return (
    <>
      <AdminHeader title="Users" tools={tools} />
      <div className="flex min-h-0 flex-1 flex-col px-4 pb-6 sm:px-[30px]">
        {error && <p role="alert" className="mb-4 rounded-2xl bg-white p-5 text-sm">{error} <button type="button" onClick={() => void reload()} className="font-semibold text-[var(--brand)] underline">Try again</button></p>}
        <div className="min-h-[160px] flex-[0_1_auto] overflow-auto rounded-2xl bg-white p-6">
          <table className="w-full min-w-[820px] border-collapse text-left text-base">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-neutral-800">
                {["Name", "Email", "Role", "Status", "Joined", "Last login", ""].map((h, i) => <th key={i} scope="col" className="py-4 pr-8 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 10 }).map((_, i) => <tr key={i}>{Array.from({ length: 7 }).map((__, j) => <td key={j} className="py-4 pr-8"><div className="h-5 animate-pulse rounded bg-neutral-100" /></td>)}</tr>)
                : slice.map((u) => (
                    <tr key={u.uid} onDoubleClick={() => setSelected(u.uid)} className="cursor-default border-b border-neutral-100 hover:bg-neutral-50">
                      <td className="max-w-[220px] py-4 pr-8"><div className="flex items-center gap-3"><span className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--brand)] text-sm font-semibold text-white">{u.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={u.photo} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : u.name.charAt(0).toUpperCase()}</span><span className="truncate font-medium">{u.name}</span></div></td>
                      <td className="max-w-[240px] truncate py-4 pr-8" title={u.email}>{u.email}</td>
                      <td className="py-4 pr-8"><Tag tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Tag></td>
                      <td className="py-4 pr-8"><Tag tone={statusOf(u.crm.status).tone}>{statusOf(u.crm.status).label}</Tag></td>
                      <td className="whitespace-nowrap py-4 pr-8">{fmt(u.createdAt)}</td>
                      <td className="whitespace-nowrap py-4 pr-8">{fmt(u.lastLoginAt)}</td>
                      <td className="relative py-2 text-right">
                        <button type="button" aria-label={`Actions for ${u.name}`} aria-expanded={menuFor === u.uid} onClick={() => setMenuFor(menuFor === u.uid ? null : u.uid)} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100"><MoreHorizontal className="h-5 w-5 text-neutral-500" /></button>
                        {menuFor === u.uid && (
                          <div className="absolute right-0 top-11 z-20 w-40 rounded-lg bg-white p-2 text-left shadow-lg ring-1 ring-black/5">
                            <button type="button" onClick={() => { setSelected(u.uid); setMenuFor(null); }} className="flex h-10 w-full items-center rounded-md px-3 hover:bg-neutral-100">Details</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!loading && rows.length === 0 && <p className="py-10 text-center text-neutral-500">{users.length ? "No users match these filters." : "No users yet. They appear here after they sign up and confirm their email."}</p>}
        </div>
        <footer className="flex flex-shrink-0 flex-wrap items-center justify-between gap-3 pt-6">
          <select aria-label="Rows per page" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className={pill}>{[20, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}</select>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center gap-1">
              <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)} className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"><ChevronLeft className="h-5 w-5" /></button>
              <span className="flex h-10 min-w-10 items-center justify-center rounded-full bg-[var(--brand)]/10 px-3 font-bold text-[var(--brand)]">{page}</span>
              <span className="px-1 text-neutral-500">of {pages}</span>
              <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => setPage(page + 1)} className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
            </nav>
          )}
          <p className="text-sm text-neutral-500">{rows.length ? `Showing ${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, rows.length)} of ${rows.length} items` : "Showing 0 items"}</p>
        </footer>
      </div>
      {current && <Drawer key={current.uid} user={current} myRole={myRole} myEmail={me?.email ?? ""} onClose={() => setSelected(null)} saveCrm={saveCrm} saveRole={saveRole} />}
    </>
  );
}

function Drawer({ user, myRole, myEmail, onClose, saveCrm, saveRole }: { user: AdminUser; myRole: Role; myEmail: string; onClose: () => void; saveCrm: (uid: string, c: AdminUser["crm"], by: string) => Promise<void>; saveRole: (uid: string, r: Role) => Promise<void> }) {
  const [tab, setTab] = useState<"detail" | "notes">("detail");
  const [status, setStatus] = useState<Status>(user.crm.status);
  const [tags, setTags] = useState(user.crm.tags.join(", "));
  const [notes, setNotes] = useState(user.crm.notes);
  const [role, setRole] = useState<Role>(user.role);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);

  const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12);
  const crmChanged = status !== user.crm.status || tagList.join("|") !== user.crm.tags.join("|") || notes !== user.crm.notes;
  const roleChanged = role !== user.role;
  const canEditRole = myRole === "superadmin" && user.role !== "superadmin";
  const dirty = crmChanged || roleChanged;

  const close = () => (!dirty || window.confirm("You have unsaved changes. Close without saving?")) && onClose();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const save = async () => {
    if (lock.current || !dirty) return;
    if (roleChanged && !window.confirm(`Change ${user.name} to ${ROLE_LABEL[role]}? ${ROLE_INFO[role]}`)) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (crmChanged) await saveCrm(user.uid, { status, tags: tagList, notes: notes.slice(0, 4000) }, myEmail);
      if (roleChanged && canEditRole) await saveRole(user.uid, role);
      setMessage("Saved.");
    } catch {
      setMessage("Could not save. You may not have permission for this change.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const facts: [string, string][] = [
    ["Email", user.email], ["Email confirmed", user.verified ? "Yes" : "No"], ["Sign-in method", user.provider === "google" ? "Google" : "Email and password"],
    ["Joined", fmt(user.createdAt)], ["Last login", fmt(user.lastLoginAt)], ["User ID", user.uid],
  ];

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button type="button" aria-label="Close details" className="absolute inset-0 bg-black/40" onClick={close} />
      <aside role="dialog" aria-modal="true" aria-label={`Details for ${user.name}`} className="relative flex h-full w-full flex-col bg-white sm:w-[70%] sm:min-w-[420px] sm:max-w-[920px]">
        <div className="flex h-14 flex-shrink-0 items-center justify-between border-b px-6">
          <div role="tablist" className="flex h-full gap-6">
            {(["detail", "notes"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("h-full border-b-2 px-1 text-sm font-semibold", tab === t ? "border-neutral-900" : "border-transparent text-neutral-500")}>{t === "detail" ? "Detail" : "Notes"}</button>)}
          </div>
          <button type="button" aria-label="Close" onClick={close} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-28 pt-6 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="min-w-0 break-words text-2xl font-bold">{user.name}</h2>
            <select aria-label="Customer status" value={status} onChange={(e) => setStatus(e.target.value as Status)} className={cn("h-9 rounded-full px-4 text-sm font-bold", statusOf(status).tone)}>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
          </div>
          {tab === "detail" ? (
            <>
              <dl className="mt-6 divide-y">{facts.map(([k, v]) => <div key={k} className="grid min-h-10 grid-cols-[130px_1fr] items-center gap-4 py-2 sm:grid-cols-[200px_1fr]"><dt className="text-neutral-500">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>
              <section className="mt-8 border-t pt-6">
                <h3 className="text-xl font-bold">Role</h3>
                <p className="mb-3 text-sm text-neutral-500">{ROLE_INFO[role]}</p>
                {canEditRole ? (
                  <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="h-12 w-full max-w-xs rounded-lg border px-4 text-base">
                    {(["admin", "support", "user"] as const).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                ) : <Tag tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role]}</Tag>}
                {!canEditRole && user.role !== "superadmin" && <p className="mt-2 text-sm text-neutral-500">Only the superadmin can change roles.</p>}
              </section>
              <section className="mt-8 border-t pt-6">
                <h3 className="text-xl font-bold">Tags</h3>
                <p className="mb-3 text-sm text-neutral-500">Separate with commas, for example: beta tester, newsletter.</p>
                <input value={tags} onChange={(e) => setTags(e.target.value)} aria-label="Tags" className="h-12 w-full rounded-lg border px-4 text-base outline-none focus:border-[var(--brand)]" />
              </section>
            </>
          ) : (
            <section className="mt-6">
              <h3 className="text-xl font-bold">Customer notes</h3>
              <p className="mb-3 text-sm text-neutral-500">Only the team can see these.</p>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={4000} rows={10} aria-label="Notes" className="w-full rounded-lg border p-4 text-base outline-none focus:border-[var(--brand)]" />
              <p className="mt-1 text-right text-xs text-neutral-500">{notes.length} / 4000</p>
            </section>
          )}
        </div>
        <div className="absolute bottom-0 right-0 flex items-center gap-4 bg-gradient-to-t from-white via-white to-transparent px-6 py-5 sm:px-10">
          {message && <span role="status" className="text-sm text-neutral-600">{message}</span>}
          <button type="button" onClick={save} disabled={!dirty || busy} className="h-12 rounded-full bg-[var(--brand)] px-8 font-bold text-white disabled:bg-neutral-200 disabled:text-neutral-500">{busy ? "Saving..." : "Save"}</button>
        </div>
      </aside>
    </div>
  );
}
