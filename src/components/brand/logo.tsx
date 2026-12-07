import { cn } from "~/lib/cn";

/** Mark: an eye whose iris is a chain link — "tlachia" = to observe. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cn("size-6", className)}>
      <path d="M2 16c3.6-6 8.3-9 14-9s10.4 3 14 9c-3.6 6-8.3 9-14 9S5.6 22 2 16Z" stroke="currentColor" strokeWidth="1.6" />
      <rect x="10.5" y="12.5" width="7" height="7" rx="2.2" stroke="var(--primary)" strokeWidth="1.6" transform="rotate(45 14 16)" />
      <rect x="14.5" y="12.5" width="7" height="7" rx="2.2" stroke="var(--primary)" strokeWidth="1.6" transform="rotate(45 18 16)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      <span>tlachia</span>
    </span>
  );
}
