import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get Movie Suggestions Made for You",
  description: "Tell Filmtwine what you feel like watching and get movie picks matched to your mood and taste, with a reason for each one.",
  alternates: { canonical: "/ask" },
};

export default function AskLayout({ children }: { children: React.ReactNode }) {
  return children;
}
