import { cn } from "~/lib/cn";

/** One h1 per view. Title left, CTAs right. */
export function PageHeader({ title, description, actions, srOnly, className }: { title: string; description?: string; actions?: React.ReactNode; srOnly?: boolean; className?: string }) {
  if (srOnly) return <h1 className="sr-only">{title}</h1>;
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="grid gap-1">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  );
}
