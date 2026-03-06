import { Skeleton } from './Skeleton';

export function BookingCardSkeleton() {
  return (
    <div className="rounded-2xl border-2 border-dark/5 overflow-hidden bg-surface-raised">
      {/* Image banner */}
      <Skeleton className="h-32 w-full" rounded="rounded-none" />

      <div className="p-4 space-y-3">
        {/* Studio name */}
        <Skeleton className="h-5 w-2/3" />
        {/* Date/time */}
        <div className="flex items-center gap-2">
          <Skeleton className="w-4 h-4" rounded="rounded-full" />
          <Skeleton className="h-3.5 w-40" />
        </div>
        {/* Status badge */}
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
}
