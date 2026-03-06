import { Card } from './Card';
import { Skeleton } from './Skeleton';

export function StudioCardSkeleton() {
  return (
    <Card className="overflow-hidden h-full">
      {/* Image placeholder */}
      <Skeleton className="h-48 w-full" rounded="rounded-none" />

      <div className="p-4 space-y-3">
        {/* Title */}
        <Skeleton className="h-5 w-3/4" />
        {/* Description lines */}
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
        {/* Host row */}
        <div className="flex items-center gap-2 pt-2">
          <Skeleton className="w-6 h-6" rounded="rounded-full" />
          <Skeleton className="h-3 w-24" />
        </div>
        {/* Price + rating row */}
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    </Card>
  );
}
