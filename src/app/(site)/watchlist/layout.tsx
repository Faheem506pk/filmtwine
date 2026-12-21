import type { Metadata } from "next";

// This page only shows what is stored in the visitor's own browser, so search engines have nothing to index.
export const metadata: Metadata = {
  title: "My Watchlist",
  description: "Movies you saved to watch later and your favorites.",
  robots: { index: false, follow: false },
};

export default function WatchlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
