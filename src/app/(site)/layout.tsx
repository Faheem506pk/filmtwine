import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MoviePicker from "@/components/MoviePicker";

// The public site: navbar, content, footer. Sign-in screens and the admin area have their own layouts.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <MoviePicker />
    </>
  );
}
