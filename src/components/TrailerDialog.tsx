"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Video } from "@/lib/types";

// The YouTube player only mounts when the dialog is open, so the page never loads the heavy embed up front.
export default function TrailerDialog({ title, videos }: { title: string; videos: Video[] }) {
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  if (videos.length === 0) return null;
  const video = videos[Math.min(current, videos.length - 1)];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2"><Play className="h-4 w-4 fill-current" /> Watch Trailer</Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-4xl gap-3 p-3 sm:p-4">
        <DialogTitle className="pr-8 text-base sm:text-lg">{title}: {video.name}</DialogTitle>
        <DialogDescription className="sr-only">Video player</DialogDescription>
        <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
          {open && (
            <iframe
              key={video.key}
              src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&rel=0`}
              title={`${title}: ${video.name}`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full"
            />
          )}
        </div>
        {videos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="More videos">
            {videos.map((v, i) => (
              <button key={v.id} type="button" role="tab" aria-selected={i === current} onClick={() => setCurrent(i)} className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-xs ${i === current ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                {v.type}: {v.name.length > 28 ? `${v.name.slice(0, 27)}…` : v.name}
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
