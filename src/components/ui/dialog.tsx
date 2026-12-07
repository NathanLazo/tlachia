"use client";

import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "~/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

const SIZES = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg", xl: "max-w-xl", "2xl": "max-w-2xl" } as const;

export function DialogContent({
  size = "lg",
  className,
  children,
  ...props
}: D.DialogContentProps & { size?: keyof typeof SIZES }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-fade-up" />
      <D.Content
        className={cn(
          "fixed top-[12vh] left-1/2 z-50 flex max-h-[76vh] w-[calc(100vw-2rem)] -translate-x-1/2 flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-2xl hairline outline-none data-[state=open]:animate-fade-up",
          SIZES[size],
          className,
        )}
        {...props}
      >
        {children}
      </D.Content>
    </D.Portal>
  );
}

export function DialogChrome({ context, title, description }: { context?: string; title: string; description?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b px-4 py-3">
      <div className="grid gap-0.5">
        <D.Title className="flex items-center gap-1.5 text-sm font-semibold">
          {context && (
            <>
              <span className="font-mono text-xs font-normal text-muted-foreground">{context}</span>
              <span className="text-muted-foreground/50">›</span>
            </>
          )}
          {title}
        </D.Title>
        {description ? (
          <D.Description className="text-xs text-muted-foreground">{description}</D.Description>
        ) : (
          <D.Description className="sr-only">{title}</D.Description>
        )}
      </div>
      <D.Close className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
        <X className="size-4" />
        <span className="sr-only">Close</span>
      </D.Close>
    </div>
  );
}

export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto p-4", className)} {...props} />;
}

export function DialogFooterBar({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center justify-end gap-2 border-t bg-muted/40 px-4 py-2.5", className)} {...props} />;
}
