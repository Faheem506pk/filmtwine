"use client";

import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUi } from "@/lib/stores";
import { cn } from "@/lib/utils";

export default function HelpMeChooseButton({ className }: { className?: string }) {
  const setPickerOpen = useUi((s) => s.setPickerOpen);
  return (
    <Button type="button" size="lg" variant="outline" onClick={() => setPickerOpen(true)} className={cn("gap-2", className)}>
      <Wand2 className="h-4 w-4" /> Help me choose
    </Button>
  );
}
