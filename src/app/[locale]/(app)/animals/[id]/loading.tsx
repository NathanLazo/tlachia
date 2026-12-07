import { Skeleton } from "~/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[1fr_320px]" aria-busy>
      <div className="grid content-start gap-6">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-12 w-full" />
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}
      </div>
      <div className="grid content-start gap-4">
        <Skeleton className="h-48" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}
