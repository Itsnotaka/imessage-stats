import { cn } from "src/lib/utils";

interface ActivityChartProps {
  data: { hour: number; count: number }[];
  peakHour?: number;
  className?: string;
}

export function ActivityChart({ data, peakHour, className }: ActivityChartProps) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  const formatHour = (hour: number) => {
    if (hour === 0) return "12a";
    if (hour === 12) return "12p";
    if (hour < 12) return `${hour}a`;
    return `${hour - 12}p`;
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-end justify-between gap-1 h-24">
        {data.map(({ hour, count }) => {
          const height = (count / maxCount) * 100;
          const isPeak = hour === peakHour;

          return (
            <div key={hour} className="flex-1 flex flex-col items-center gap-1">
              <div
                className={cn(
                  "w-full rounded-t transition-all",
                  isPeak ? "bg-primary" : "bg-muted-foreground/30",
                )}
                style={{ height: `${Math.max(height, 2)}%` }}
                title={`${formatHour(hour)}: ${count.toLocaleString()} messages`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>12am</span>
        <span>6am</span>
        <span>12pm</span>
        <span>6pm</span>
        <span>11pm</span>
      </div>
      {peakHour !== undefined && (
        <p className="text-sm text-muted-foreground">
          Peak activity at{" "}
          <span className="text-foreground font-medium">{formatHour(peakHour)}</span>
        </p>
      )}
    </div>
  );
}
