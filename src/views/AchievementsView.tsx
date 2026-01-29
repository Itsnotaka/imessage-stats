import { useMemo, useState } from "react";
import { Trophy, Filter } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { AchievementCard } from "@/components/achievements/AchievementCard";
import {
  computeAchievements,
  type Rarity,
  type UnlockedAchievement,
} from "@/lib/achievements";
import type { MessageStats, WrappedStats } from "@/lib/queries";
import { cn } from "@/lib/utils";

interface AchievementsViewProps {
  stats: MessageStats;
  wrapped: WrappedStats;
}

type FilterType = "all" | "unlocked" | "locked" | Rarity;

const filterOptions: { value: FilterType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unlocked", label: "Unlocked" },
  { value: "locked", label: "Locked" },
  { value: "legendary", label: "Legendary" },
  { value: "epic", label: "Epic" },
  { value: "rare", label: "Rare" },
  { value: "uncommon", label: "Uncommon" },
  { value: "common", label: "Common" },
];

export function AchievementsView({ stats, wrapped }: AchievementsViewProps) {
  const [filter, setFilter] = useState<FilterType>("all");

  const achievements = useMemo(
    () => computeAchievements(stats, wrapped),
    [stats, wrapped]
  );

  const filteredAchievements = useMemo(() => {
    let filtered: UnlockedAchievement[] = achievements;

    switch (filter) {
      case "unlocked":
        filtered = achievements.filter((a) => a.unlocked);
        break;
      case "locked":
        filtered = achievements.filter((a) => !a.unlocked);
        break;
      case "legendary":
      case "epic":
      case "rare":
      case "uncommon":
      case "common":
        filtered = achievements.filter((a) => a.currentRarity === filter);
        break;
    }

    // Sort: unlocked first, then by rarity (legendary > common), then by progress
    const rarityOrder: Record<Rarity, number> = {
      legendary: 5,
      epic: 4,
      rare: 3,
      uncommon: 2,
      common: 1,
    };

    return filtered.toSorted((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      if (rarityOrder[a.currentRarity] !== rarityOrder[b.currentRarity]) {
        return rarityOrder[b.currentRarity] - rarityOrder[a.currentRarity];
      }
      return b.progress - a.progress;
    });
  }, [achievements, filter]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalCount = achievements.length;

  const rarityStats = useMemo(() => {
    const stats: Record<Rarity, { unlocked: number; total: number }> = {
      legendary: { unlocked: 0, total: 0 },
      epic: { unlocked: 0, total: 0 },
      rare: { unlocked: 0, total: 0 },
      uncommon: { unlocked: 0, total: 0 },
      common: { unlocked: 0, total: 0 },
    };

    achievements.forEach((a) => {
      stats[a.currentRarity].total++;
      if (a.unlocked) stats[a.currentRarity].unlocked++;
    });

    return stats;
  }, [achievements]);

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold flex items-center gap-2">
              <Trophy className="h-6 w-6 text-amber-400" />
              Achievements
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Collect badges based on your messaging milestones
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold tabular-nums">
              {unlockedCount}
              <span className="text-muted-foreground text-lg">/{totalCount}</span>
            </p>
            <p className="text-xs text-muted-foreground">Unlocked</p>
          </div>
        </div>

        {/* Rarity breakdown */}
        <div className="flex flex-wrap gap-3">
          {(["legendary", "epic", "rare", "uncommon", "common"] as Rarity[]).map(
            (rarity) => (
              <div
                key={rarity}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs",
                  rarity === "legendary" && "bg-amber-500/10 text-amber-400",
                  rarity === "epic" && "bg-purple-500/10 text-purple-400",
                  rarity === "rare" && "bg-blue-500/10 text-blue-400",
                  rarity === "uncommon" && "bg-emerald-500/10 text-emerald-400",
                  rarity === "common" && "bg-zinc-500/10 text-zinc-400"
                )}
              >
                <span className="capitalize font-medium">{rarity}</span>
                <span className="tabular-nums">
                  {rarityStats[rarity].unlocked}/{rarityStats[rarity].total}
                </span>
              </div>
            )
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-muted-foreground" />
          {filterOptions.map((option) => (
            <Button
              key={option.value}
              variant={filter === option.value ? "default" : "ghost"}
              size="sm"
              onClick={() => setFilter(option.value)}
              className={cn(
                "h-7 text-xs",
                filter === option.value && "bg-primary text-primary-foreground"
              )}
            >
              {option.label}
            </Button>
          ))}
        </div>

        {/* Achievement grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredAchievements.map((achievement) => (
            <AchievementCard key={achievement.def.id} achievement={achievement} />
          ))}
        </div>

        {filteredAchievements.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No achievements match this filter</p>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
