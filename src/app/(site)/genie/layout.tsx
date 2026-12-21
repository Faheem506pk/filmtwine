import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Movie Genie: I Guess the Movie You Are Thinking Of",
  description: "Think of any movie and answer a few questions. The Filmtwine genie narrows it down and guesses your movie.",
  alternates: { canonical: "/genie" },
};

export default function GenieLayout({ children }: { children: React.ReactNode }) {
  return children;
}
