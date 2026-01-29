import { Avatar, AvatarFallback, AvatarImage } from "src/components/ui/avatar";
import { cn } from "src/lib/utils";

interface ContactRowProps {
  displayName: string;
  contact: string;
  photoData: string | null;
  total: number;
  sent: number;
  received: number;
  lastMessageDate: string | null;
  onClick?: () => void;
  isSelected?: boolean;
  rank?: number;
}

export function ContactRow({
  displayName,
  photoData,
  total,
  lastMessageDate,
  onClick,
  isSelected,
  rank,
}: ContactRowProps) {
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors",
        "hover:bg-muted/50",
        isSelected && "bg-muted",
      )}
    >
      {rank && (
        <span className="w-6 text-center text-xs font-medium text-muted-foreground tabular-nums">
          {rank}
        </span>
      )}
      <Avatar size="default">
        {photoData && <AvatarImage src={photoData} alt={displayName} />}
        <AvatarFallback>{initials}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{displayName}</p>
        <p className="text-xs text-muted-foreground truncate">{total.toLocaleString()} messages</p>
      </div>
      {lastMessageDate && (
        <span className="text-xs text-muted-foreground shrink-0">
          {formatDate(lastMessageDate)}
        </span>
      )}
    </button>
  );
}
