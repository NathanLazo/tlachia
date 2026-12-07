import { Skeleton } from "~/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-6 py-24" aria-busy>
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-12" />
      {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)}
    </div>
  );
}
