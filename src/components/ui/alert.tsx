import { AlertTriangle } from "lucide-react";
import { cn } from "~/lib/cn";

export function Alert({ title, description, action, className }: { title: string; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-lg bg-destructive/8 p-3 text-sm shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--destructive)_25%,transparent)]", className)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
      <div className="grid flex-1 gap-1">
        <p className="font-medium text-destructive">{title}</p>
        {description && <div className="text-xs text-muted-foreground">{description}</div>}
      </div>
      {action}
    </div>
  );
}
