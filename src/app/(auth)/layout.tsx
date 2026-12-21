import type { Metadata } from "next";

// Account screens are private and add nothing to search, so they are kept out of the index.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
