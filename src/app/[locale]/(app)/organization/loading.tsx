import { Skeleton } from "~/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="grid max-w-3xl gap-6 p-6" aria-busy>
      <Skeleton className="h-6 w-56" />
      <Skeleton className="h-28" />
      <Skeleton className="h-64" />
    </div>
  );
}
