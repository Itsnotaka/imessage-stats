import { cn } from "@/lib/utils";

interface EmojiListProps {
  emojis: [string, number][];
  className?: string;
}

export function EmojiList({ emojis, className }: EmojiListProps) {
  if (emojis.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      {emojis.slice(0, 5).map(([emoji, count], index) => (
        <div key={emoji} className="flex items-center gap-3">
          <span className="text-2xl emoji">{emoji}</span>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">#{index + 1}</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {count.toLocaleString()}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{
                  width: `${(count / emojis[0][1]) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
