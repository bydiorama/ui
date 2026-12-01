// Fixture: a file the scorer must report as clean (0 deviations).
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn } from "@/lib/cn";

export function SaveBar({ busy }: { busy: boolean }) {
  return (
    <div className={cn("flex items-center gap-md border-t border-b-elevated bg-surface p-lg")}>
      <Badge variant="success" size="sm">
        Saved
      </Badge>
      <Button variant="primary" size="md" isBusy={busy}>
        Save changes
      </Button>
      <Button variant={"ghost"} size="md">
        Cancel
      </Button>
      <a href="#main" className="text-body-sm text-ink-secondary">
        Skip to content
      </a>
    </div>
  );
}
