import { Skeleton } from "~/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="grid gap-3 py-3" aria-busy>
      <div className="flex justify-between px-4">
        <Skeleton className="h-9 w-96 max-w-full" />
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="grid gap-px border-y">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex gap-6 px-4 py-3.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
