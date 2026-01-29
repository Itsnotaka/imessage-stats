import { cn } from "@/lib/utils";
import type { UnlockedAchievement, Rarity } from "@/lib/achievements";
import { getRarityBorder, getRarityGlow } from "@/lib/achievements";

interface AchievementCardProps {
  achievement: UnlockedAchievement;
}

const rarityLabels: Record<Rarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

const rarityTextColors: Record<Rarity, string> = {
  common: "text-zinc-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400",
};

const rarityBgColors: Record<Rarity, string> = {
  common: "bg-zinc-500/10",
  uncommon: "bg-emerald-500/10",
  rare: "bg-blue-500/10",
  epic: "bg-purple-500/10",
  legendary: "bg-amber-500/10",
};

export function AchievementCard({ achievement }: AchievementCardProps) {
  const { def, unlocked, progress, currentRarity, currentTier } = achievement;
  const isLegendary = currentRarity === "legendary";
  const tierLabel = def.tiers?.[currentTier]?.label;

  const description = def.tiers
    ? def.description.replace("{threshold}", def.tiers[unlocked ? currentTier : 0].threshold.toLocaleString())
    : def.description;

  return (
    <div
      className={cn(
        "group relative aspect-[3/4] rounded-xl border-2 p-4 flex flex-col transition-all duration-300",
        "bg-card/80 backdrop-blur-sm",
        getRarityBorder(currentRarity),
        unlocked && getRarityGlow(currentRarity),
        unlocked && "shadow-lg hover:shadow-xl hover:scale-[1.02]",
        !unlocked && "opacity-60 grayscale-[50%]",
        isLegendary && unlocked && "achievement-legendary"
      )}
    >
      {/* Holographic overlay for legendary */}
      {isLegendary && unlocked && (
        <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
          <div className="absolute inset-0 achievement-holo-shine" />
        </div>
      )}

      {/* Rarity badge */}
      <div className="flex items-center justify-between mb-3">
        <span
          className={cn(
            "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full",
            rarityBgColors[currentRarity],
            rarityTextColors[currentRarity]
          )}
        >
          {tierLabel ? `${tierLabel}` : rarityLabels[currentRarity]}
        </span>
        {unlocked && (
          <span className="text-[10px] text-muted-foreground">✓ Unlocked</span>
        )}
      </div>

      {/* Icon */}
      <div className="flex-1 flex items-center justify-center">
        <span
          className={cn(
            "text-6xl transition-transform duration-300 emoji",
            unlocked && "group-hover:scale-110",
            !unlocked && "opacity-50"
          )}
        >
          {def.icon}
        </span>
      </div>

      {/* Name & Description */}
      <div className="mt-auto space-y-2">
        <h3
          className={cn(
            "font-semibold text-sm text-center",
            unlocked ? rarityTextColors[currentRarity] : "text-muted-foreground"
          )}
        >
          {def.name}
        </h3>
        <p className="text-xs text-muted-foreground text-center leading-relaxed">
          {description}
        </p>

        {/* Progress bar */}
        {!unlocked && (
          <div className="mt-2">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  "bg-gradient-to-r",
                  currentRarity === "common" && "from-zinc-500 to-zinc-400",
                  currentRarity === "uncommon" && "from-emerald-500 to-emerald-400",
                  currentRarity === "rare" && "from-blue-500 to-blue-400",
                  currentRarity === "epic" && "from-purple-500 to-purple-400",
                  currentRarity === "legendary" && "from-amber-500 to-yellow-400"
                )}
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground text-center mt-1">
              {progress.toFixed(0)}%
            </p>
          </div>
        )}

        {/* Tier progress for tiered achievements */}
        {unlocked && def.tiers && currentTier < def.tiers.length - 1 && (
          <div className="mt-2">
            <p className="text-[10px] text-muted-foreground text-center">
              Next: {def.tiers[currentTier + 1].label}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
