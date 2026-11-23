import { Skeleton } from '../ui/Skeleton';

/** Loading skeleton that mirrors the dashboard's layout shape. */
export function DashboardSkeleton() {
  return (
    <div className="animate-fade-in">
      {/* Hero / overview */}
      <div className="card p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Skeleton className="h-16 w-16 rounded-2xl" />
            <div className="space-y-3">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-4 w-80 max-w-full" />
              <div className="flex gap-2 pt-1">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          </div>
          <Skeleton className="h-24 w-24 shrink-0 rounded-2xl" />
        </div>
      </div>

      {/* Metric cards */}
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="card p-5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-8 w-16" />
            <Skeleton className="mt-2 h-3 w-24" />
          </div>
        ))}
      </div>

      {/* Health + AI summary */}
      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <div className="card p-6 lg:col-span-2">
          <Skeleton className="h-4 w-32" />
          <div className="mx-auto mt-6 h-44 w-44 rounded-full" />
          <div className="mt-6 space-y-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-3 w-full" />
            ))}
          </div>
        </div>
        <div className="card p-6 lg:col-span-3">
          <Skeleton className="h-4 w-32" />
          <div className="mt-6 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-full" />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-11/12" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        </div>
      </div>

      {/* Two chart cards */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="card p-6">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-4 h-56 w-full" />
          </div>
        ))}
      </div>

      {/* Wide chart */}
      <div className="card mt-5 p-6">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="mt-4 h-60 w-full" />
      </div>

      {/* Heatmap */}
      <div className="card mt-5 p-6">
        <Skeleton className="h-5 w-40" />
        <div className="mt-5 flex flex-wrap gap-1">
          {Array.from({ length: 182 }, (_, i) => (
            <Skeleton key={i} className="h-3 w-3 rounded-[3px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
