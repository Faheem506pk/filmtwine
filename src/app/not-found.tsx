import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
    <Navbar />
    <div className="flex min-h-[70vh] items-center justify-center px-4 pt-20 text-center">
      <div>
        <p className="mb-2 text-sm font-medium uppercase tracking-wider text-muted-foreground">404</p>
        <h1 className="mb-4 text-3xl font-bold md:text-4xl">This page could not be found</h1>
        <p className="mx-auto mb-8 max-w-md text-muted-foreground">The movie or page you are looking for may have moved or never existed.</p>
        <Button asChild size="lg"><Link href="/movies">Browse movies</Link></Button>
      </div>
    </div>
    <Footer />
    </>
  );
}
