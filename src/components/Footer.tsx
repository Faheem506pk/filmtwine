import Link from "next/link";
import { Instagram, Linkedin, Youtube } from "lucide-react";

const links = "inline-flex min-h-9 items-center text-sm text-muted-foreground transition-colors hover:text-foreground";

export default function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="px-4 py-12 sm:px-6 md:px-12 md:py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2 space-y-4 md:col-span-1">
            <Link href="/" className="inline-block font-display text-xl font-semibold tracking-tight">
              <span className="pr-1">CINEMATIC</span>
              <span className="text-muted-foreground">VISTAS</span>
            </Link>
            <ul className="flex space-x-4">
              <li><a href="https://www.instagram.com/faheem506pk_" rel="noopener noreferrer" aria-label="Instagram" className={links}><Instagram className="h-5 w-5" /></a></li>
              <li><a href="https://www.linkedin.com/in/faheem506pk/" rel="noopener noreferrer" aria-label="LinkedIn" className={links}><Linkedin className="h-5 w-5" /></a></li>
              <li><a href="https://www.youtube.com/@faheem506pk" rel="noopener noreferrer" aria-label="YouTube" className={links}><Youtube className="h-5 w-5" /></a></li>
            </ul>
          </div>
          <nav aria-label="Browse">
            <h2 className="mb-3 text-sm font-semibold">Browse</h2>
            <ul className="space-y-2">
              <li><Link href="/movies" className={links}>All movies</Link></li>
              <li><Link href="/movies?sort=vote_average.desc" className={links}>Top rated</Link></li>
              <li><Link href="/movies?sort=primary_release_date.desc" className={links}>Newest</Link></li>
              <li><Link href="/watchlist" className={links}>My watchlist</Link></li>
            </ul>
          </nav>
          <nav aria-label="Genres">
            <h2 className="mb-3 text-sm font-semibold">Genres</h2>
            <ul className="space-y-2">
              <li><Link href="/movies?genre=28" className={links}>Action</Link></li>
              <li><Link href="/movies?genre=12" className={links}>Adventure</Link></li>
              <li><Link href="/movies?genre=35" className={links}>Comedy</Link></li>
              <li><Link href="/movies?genre=878" className={links}>Science Fiction</Link></li>
            </ul>
          </nav>
          <nav aria-label="Company">
            <h2 className="mb-3 text-sm font-semibold">Site</h2>
            <ul className="space-y-2">
              <li><Link href="/about" className={links}>About</Link></li>
              <li><Link href="/contact" className={links}>Contact</Link></li>
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t pt-6 text-sm text-muted-foreground md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Cinematic Vistas. All rights reserved.</p>
          <p>Movie data and images from TMDB. This product is not endorsed or certified by TMDB.</p>
        </div>
      </div>
    </footer>
  );
}
