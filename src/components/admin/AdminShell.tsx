"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LayoutDashboard, Menu, Shield, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { roleOf, useAuth } from "@/lib/auth";
import { ROLE_LABEL, isStaff } from "@/lib/roles";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/roles", label: "Roles", icon: Shield },
];

// Brand colour of the admin. Everything else is white and grey, as in the admin UI reference.
const brand = { "--brand": "#7c5cf0" } as React.CSSProperties;

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, user, storedRole } = useAuth();
  const role = roleOf(user, storedRole);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/admin");
    else if (ready && user && !user.verified) router.replace("/verify-email?next=/admin");
  }, [ready, user, router]);
  useEffect(() => setOpen(false), [pathname]);

  if (!ready || !user?.verified) return <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8] text-sm text-muted-foreground" style={brand}>Loading...</div>;

  if (!isStaff(role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8] px-4 text-center" style={brand}>
        <div className="max-w-sm rounded-2xl bg-white p-8">
          <h1 className="text-2xl font-bold">No access</h1>
          <p className="mt-2 text-muted-foreground">This area is only for the Filmtwine team.</p>
          <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-[var(--brand)] px-6 font-semibold text-white">Back to the site</Link>
        </div>
      </div>
    );
  }

  const items = NAV.filter((n) => n.href !== "/admin/roles" || role === "superadmin");
  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col bg-white">
      <div className="flex h-[104px] items-center gap-3 px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/filmtwine-mark.svg" alt="" width={44} height={44} className="h-11 w-11 rounded-xl" />
        <span className="text-[22px] font-bold">Filmtwine</span>
      </div>
      <ul className="flex-1 space-y-1 px-3">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex h-12 items-center gap-3 rounded-full px-4 text-base font-medium", active ? "bg-[var(--brand)]/10 font-semibold text-[var(--brand)]" : "text-neutral-600 hover:bg-neutral-100")}>
                <Icon className="h-5 w-5" /> {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="space-y-2 border-t p-4">
        <p className="truncate px-2 text-sm text-neutral-500">{user.email}<br /><span className="font-medium text-neutral-800">{ROLE_LABEL[role]}</span></p>
        <Link href="/" className="flex h-12 items-center gap-3 rounded-full px-4 text-base text-neutral-600 hover:bg-neutral-100"><ArrowLeft className="h-5 w-5" /> Back to site</Link>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F7F8] text-neutral-900" style={brand}>
      <aside className="sticky top-0 hidden h-screen w-[210px] flex-shrink-0 border-r bg-white lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[250px] shadow-xl">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <button type="button" onClick={() => setOpen(!open)} aria-label="Open menu" className="absolute left-4 top-7 z-10 flex h-12 w-12 items-center justify-center rounded-full border bg-white lg:hidden">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        <main id="main" className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}

/** The header band: title on the left, the tools this page needs on the right. Same height as the sidebar logo row. */
export function AdminHeader({ title, tools }: { title: string; tools?: React.ReactNode }) {
  return (
    <header className="flex min-h-[104px] flex-wrap items-center justify-between gap-3 px-4 py-7 pl-20 sm:px-[30px] sm:pl-20 lg:pl-[30px]">
      <h1 className="text-[28px] font-bold leading-tight sm:text-[32px]">{title}</h1>
      {tools && <div className="flex flex-wrap items-center gap-3">{tools}</div>}
    </header>
  );
}
