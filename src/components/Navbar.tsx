"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, LayoutDashboard, LogOut, Menu, Search, Wand2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLibrary, useUi } from "@/lib/stores";
import { roleOf, signOutUser, useAuth } from "@/lib/auth";
import { isStaff } from "@/lib/roles";
import SearchBar from "./SearchBar";

const navLinks = [
  { title: "Home", path: "/" },
  { title: "Movies", path: "/movies" },
  { title: "For You", path: "/ask" },
  { title: "Genie", path: "/genie" },
  { title: "About", path: "/about" },
  { title: "Contact", path: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const { searchOpen, menuOpen, setSearchOpen, setMenuOpen, setPickerOpen } = useUi();
  const count = useLibrary((s) => s.watchlist.length);
  const { ready, user, storedRole } = useAuth();
  const signedIn = ready && !!user?.verified;
  const staff = isStaff(roleOf(user, storedRole));
  const [accountOpen, setAccountOpen] = useState(false);
  const overHero = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    // Also check when the page finishes loading or comes back from the back button, because the browser may restore
    // the scroll position after the first check.
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("load", onScroll);
    window.addEventListener("pageshow", onScroll);
    const frame = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("load", onScroll);
      window.removeEventListener("pageshow", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    setAccountOpen(false);
  }, [pathname, setMenuOpen, setSearchOpen]);

  // "/" opens search from anywhere, unless the person is already typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  const tone = overHero ? "text-gray-200 hover:text-white" : "text-muted-foreground hover:text-foreground";
  const active = (path: string) => (path === "/" ? pathname === "/" : pathname.startsWith(path));

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-200", overHero ? "bg-gradient-to-b from-black/50 to-transparent" : "bg-background/85 shadow-sm backdrop-blur-xl")}>
      <div className="px-4 sm:px-6 md:px-12">
        <div className="flex h-16 items-center justify-between md:h-20">
          <Link href="/" className="flex items-center gap-2.5 font-display text-base font-semibold tracking-tight min-[360px]:text-lg sm:text-xl" aria-label="Filmtwine, home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/filmtwine-mark.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            <span className={cn(overHero && "text-white")}>FILM<span className={overHero ? "text-violet-300" : "text-violet-600"}>TWINE</span></span>
          </Link>

          <nav className="hidden items-center space-x-8 md:flex" aria-label="Main">
            {navLinks.map((l) => (
              <Link key={l.path} href={l.path} aria-current={active(l.path) ? "page" : undefined} className={cn("relative py-1 text-sm font-medium transition-colors story-link", active(l.path) ? (overHero ? "font-semibold text-white" : "font-semibold text-foreground") : tone)}>
                {l.title}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search movies" aria-expanded={searchOpen} className={cn("flex h-11 w-11 items-center justify-center rounded-md", tone)}>
              <Search className="h-5 w-5" />
            </button>
            <Link href="/watchlist" aria-label={`Watchlist${count ? `, ${count} saved` : ""}`} className={cn("relative flex h-11 w-11 items-center justify-center rounded-md", tone)}>
              <Bookmark className="h-5 w-5" />
              {count > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">{count > 99 ? "99+" : count}</span>}
            </Link>
            <button type="button" onClick={() => setPickerOpen(true)} className={cn("ml-1 hidden h-10 items-center gap-2 rounded-full px-4 text-sm font-medium lg:inline-flex", overHero ? "bg-white/15 text-white hover:bg-white/25" : "bg-muted text-foreground hover:bg-muted/70")}>
              <Wand2 className="h-4 w-4" /> Help me choose
            </button>
            {staff && (
              <Link href="/admin" className={cn("ml-1 hidden h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium md:inline-flex", overHero ? "border-white/40 text-white hover:bg-white/15" : "border-violet-300 text-violet-700 hover:bg-violet-50")}>
                <LayoutDashboard className="h-4 w-4" /> Admin dashboard
              </Link>
            )}
            {signedIn ? (
              <div className="relative">
                <button type="button" onClick={() => setAccountOpen(!accountOpen)} aria-label="Account menu" aria-expanded={accountOpen} className="ml-1 flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-violet-600 text-sm font-semibold text-white">
                  {user?.photo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={user.photo} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : (user?.name || "?").charAt(0).toUpperCase()}
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border bg-background p-2 text-foreground shadow-xl">
                    <div className="border-b px-3 py-2"><p className="truncate text-sm font-medium">{user?.name}</p><p className="truncate text-xs text-muted-foreground">{user?.email}</p></div>
                    <Link href="/watchlist" className="flex min-h-10 items-center gap-2 rounded-md px-3 text-sm hover:bg-muted"><Bookmark className="h-4 w-4" /> My watchlist</Link>
                    {staff && <Link href="/admin" className="flex min-h-10 items-center gap-2 rounded-md px-3 text-sm hover:bg-muted"><LayoutDashboard className="h-4 w-4" /> Admin dashboard</Link>}
                    <button type="button" onClick={() => void signOutUser()} className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm hover:bg-muted"><LogOut className="h-4 w-4" /> Sign out</button>
                  </div>
                )}
              </div>
            ) : ready ? (
              <Link href="/login" className={cn("ml-1 inline-flex h-10 items-center rounded-full px-4 text-sm font-medium", overHero ? "bg-white text-black hover:bg-white/90" : "bg-primary text-primary-foreground hover:bg-primary/90")}>Sign in</Link>
            ) : null}
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} className={cn("flex h-11 w-11 items-center justify-center rounded-md md:hidden", tone)}>
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <div className="animate-fade-in border-b bg-background/95 backdrop-blur-md md:hidden">
          <nav className="flex flex-col px-4 py-2 sm:px-6" aria-label="Mobile">
            {[...navLinks, { title: "Watchlist", path: "/watchlist" }, ...(staff ? [{ title: "Admin dashboard", path: "/admin" }] : []), ...(!signedIn && ready ? [{ title: "Sign in", path: "/login" }] : [])].map((l) => (
              <Link key={l.path} href={l.path} className={cn("flex min-h-12 items-center text-base font-medium", active(l.path) ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {l.title}
              </Link>
            ))}
          </nav>
          <div className="px-4 pb-3 sm:px-6"><button type="button" onClick={() => setPickerOpen(true)} className="flex min-h-12 w-full items-center gap-2 text-base font-medium"><Wand2 className="h-5 w-5" /> Help me choose</button></div>
        </div>
      )}

      {searchOpen && (
        <div className="animate-fade-in border-b bg-background/95 backdrop-blur-md">
          <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
            <SearchBar onClose={() => setSearchOpen(false)} />
          </div>
        </div>
      )}
    </header>
  );
}
