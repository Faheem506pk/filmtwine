import Link from "next/link";

// The separate screen for signing in and signing up: no site navbar or footer, just the form beside a brand panel.
export default function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#1b1530] p-12 text-white lg:flex" aria-hidden="true">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-fuchsia-500/10 blur-3xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="relative flex items-center gap-3 text-2xl font-semibold"><img src="/filmtwine-mark.svg" alt="" width={44} height={44} className="h-11 w-11 rounded-xl" />FILM<span className="-ml-2.5 text-violet-300">TWINE</span></div>
        <div className="relative max-w-md">
          <p className="text-4xl font-bold leading-tight">Tell us what you feel like watching.</p>
          <p className="mt-4 text-lg text-white/70">Save your watchlist and favorites to your account and pick up on any device.</p>
        </div>
        <p className="relative text-sm text-white/50">Movie data from TMDB.</p>
      </aside>
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex items-center gap-2.5 font-display text-xl font-semibold lg:hidden" aria-label="Filmtwine, home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/filmtwine-mark.svg" alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
            <span>FILM<span className="text-violet-600">TWINE</span></span>
          </Link>
          <h1 className="text-3xl font-bold">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-muted-foreground">{footer}</div>}
          <p className="mt-10 text-center text-xs text-muted-foreground"><Link href="/" className="underline">Back to Filmtwine</Link></p>
        </div>
      </section>
    </main>
  );
}
