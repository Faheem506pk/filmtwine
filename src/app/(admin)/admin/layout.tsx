import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";

// The admin area is private: never indexed, links on it never followed, and it is not in the sitemap or robots allow list.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Filmtwine Admin" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
