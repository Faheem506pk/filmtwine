import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}

// Plain links, so every page of results can be reached and indexed without JavaScript.
export default function Pagination({ page, totalPages, hrefFor }: Props) {
  const last = Math.min(totalPages, 500);
  if (last <= 1) return null;
  const pages = new Set([1, last, page - 1, page, page + 1]);
  const list = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const item = "flex h-11 min-w-11 items-center justify-center rounded-md border px-3 text-sm";

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} rel="prev" className={cn(item, "hover:bg-muted")} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Link>
      )}
      {list.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - list[i - 1] > 1 && <span className="px-1 text-muted-foreground" aria-hidden="true">…</span>}
          <Link href={hrefFor(p)} aria-current={p === page ? "page" : undefined} className={cn(item, p === page ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{p}</Link>
        </span>
      ))}
      {page < last && (
        <Link href={hrefFor(page + 1)} rel="next" className={cn(item, "hover:bg-muted")} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Link>
      )}
    </nav>
  );
}
