"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 pt-20 text-center">
      <div>
        <h1 className="mb-4 text-3xl font-bold">Something went wrong</h1>
        <p className="mx-auto mb-8 max-w-md text-muted-foreground">We could not load this page. Please try again.</p>
        <Button size="lg" onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
