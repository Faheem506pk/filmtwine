<p align="center">
  <img src="public/filmtwine-logo.svg" alt="Filmtwine" height="64" />
</p>

<p align="center"><b>Tell Filmtwine what you feel like watching. Get movies picked for your taste.</b></p>

<p align="center"><a href="https://filmtwine.vercel.app">filmtwine.vercel.app</a></p>

![Home](docs/screenshots/home.jpg)

## What it does

- **For You suggestions.** Type a sentence such as "cozy feel-good movie for a rainy night", "best 90s action comedy" or "movies like Inception but not too violent". Filmtwine reads the genre, mood, decade, language and length, finds matches, and says why each one fits. No AI service and no API key are involved.
- **Filters.** Genre (several at once), sort, release year, minimum rating and language. Filters live in the URL, so a filtered list can be shared and bookmarked.
- **Movie pages.** Trailer player, cast, director, rating, budget and revenue, and a "More like this" row.
- **Watchlist and favorites.** Saved on the visitor's own device (IndexedDB). No account needed.
- **Search suggestions.** Live results with posters as you type, cached in IndexedDB so repeat searches are instant. Press `/` to open search from anywhere.

| For You | Filters | Movie page |
|---|---|---|
| ![For You](docs/screenshots/for-you.jpg) | ![Filters](docs/screenshots/filters.jpg) | ![Movie](docs/screenshots/movie.jpg) |

## How the suggestions work

The request is parsed with plain rules: genre words, mood words ("cozy", "mind-bending"), decades ("90s"), languages, quality words ("best", "hidden gem"), length ("short"), "not too violent", and "like <movie>". The result becomes a TMDB discover query, or the recommendations of the movie you named. If a mix is too strict to return enough films, one rule is loosened at a time. Movies you saved can also drive the picks when you ask to be surprised.

## Vibe search (free, in the browser)

"Match my vibe" on the For You page compares the feel of a sentence with about 250 movies using a small open model (all-MiniLM-L6-v2) that runs on the visitor's device in a web worker. There is no key, no server cost and the sentence never leaves the browser. The first use downloads about 25 MB (the library from jsDelivr, pinned to one version, and the model from Hugging Face) and learns the movies once; the results are saved in IndexedDB, so later searches are instant.

## SEO and AI search

- Server-rendered pages with unique titles, descriptions and canonical links.
- JSON-LD: `WebSite` with a site search box, `Organization`, `Movie` (rating, cast, director, trailer), `BreadcrumbList` and `ItemList`.
- Dynamic `sitemap.xml` built from live TMDB lists, `robots.txt` that welcomes search and AI crawlers, and a generated share card.
- `/llms.txt` and `/llms-full.txt` describe the site for AI assistants.
- Only the plain movie list and single-genre pages are indexed. Other filter combinations are `noindex` to avoid duplicates.

## Tech

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · Zustand · IndexedDB (`idb-keyval`) · TMDB API · Vercel

## Run it locally

```bash
npm install
cp .env.example .env     # add your TMDB_API_KEY
npm run dev              # http://localhost:8080
```

Get a free key at [themoviedb.org](https://www.themoviedb.org/settings/api). The key is only read on the server and never reaches the browser.

| Variable | Purpose |
|---|---|
| `TMDB_API_KEY` | TMDB key (the older `VITE_TMDB_API_KEY` name also works) |
| `NEXT_PUBLIC_SITE_URL` | Public address used in links and the sitemap (optional) |

## Project layout

```
src/app          pages, API routes, sitemap, robots, llms.txt, share card
src/components   UI, filters, search, watchlist, trailer dialog
src/lib          TMDB client, suggestion engine, Zustand stores, IndexedDB cache
public           logo, icons and site verification files
```

## Accounts, roles and the admin area

- Sign in with Google or email and password. Email accounts must confirm their address first; forgot-password sends a reset link. Sign-in screens are separate from the site layout.
- Watchlist and favorites sync to Firestore for signed-in users (merged with what is on the device).
- Roles: `superadmin` (the verified email in `NEXT_PUBLIC_SUPERADMIN_EMAIL`), `admin`, `support` and `user`. Only the superadmin changes roles.
- `/admin` has a dashboard, a users table that doubles as a small CRM (status, tags, notes) and a roles page. It is noindex, nofollow and blocked in `robots.txt`.
- `firestore.rules` holds the security rules. Publish them in the Firebase console and keep the superadmin email in the file the same as in `.env`.

Set the `NEXT_PUBLIC_FIREBASE_*` variables from `.env.example` locally and in Vercel. In Firebase, enable the Google and Email/Password providers, create a Firestore database and add your domain under Authentication, Settings, Authorized domains.

## Credits

Movie data and images come from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
