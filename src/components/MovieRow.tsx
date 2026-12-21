"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { toSummary, type Movie } from "@/lib/types";
import MovieCard from "./MovieCard";

interface Props {
  title: string;
  subtitle?: string;
  movies: Movie[];
  className?: string;
  id?: string;
}

export default function MovieRow({ title, subtitle, movies, className, id }: Props) {
  const ref = useRef<HTMLUListElement>(null);
  const [can, setCan] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCan({ left: el.scrollLeft > 4, right: el.scrollLeft < el.scrollWidth - el.clientWidth - 8 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update, movies]);

  const scroll = (dir: -1 | 1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (movies.length === 0) return null;

  return (
    <section className={cn("group/row relative py-8 md:py-10", className)} aria-labelledby={id}>
      <div className="mb-4 px-4 sm:px-6 md:mb-6 md:px-12">
        <h2 id={id} className="text-2xl font-bold md:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="relative">
        <ul ref={ref} className="hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:gap-4 sm:px-6 md:px-12">
          {movies.map((m, i) => (
            <li key={m.id} className="w-[140px] flex-shrink-0 snap-start sm:w-[170px] md:w-[210px] min-[1800px]:w-[260px] min-[2400px]:w-[320px]">
              <MovieCard movie={toSummary(m)} sizes="(min-width: 1800px) 260px, (min-width: 768px) 210px, 170px" priority={i < 3} />
            </li>
          ))}
        </ul>
        {can.left && (
          <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className="absolute left-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition hover:bg-black group-hover/row:opacity-100 focus-visible:opacity-100 md:flex">
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        {can.right && (
          <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className="absolute right-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition hover:bg-black group-hover/row:opacity-100 focus-visible:opacity-100 md:flex">
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </section>
  );
}
