import type { MessageStats, WrappedStats } from "./queries";

export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export interface AchievementTier {
  threshold: number;
  rarity: Rarity;
  label?: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: "volume" | "behavior" | "streak" | "expression" | "special";
  tiers?: AchievementTier[];
  rarity?: Rarity;
  check: (stats: MessageStats, wrapped: WrappedStats) => { unlocked: boolean; progress: number; tier?: number };
}

export interface UnlockedAchievement {
  def: AchievementDef;
  unlocked: boolean;
  progress: number;
  currentTier: number;
  currentRarity: Rarity;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // Volume Milestones
  {
    id: "chatterbox",
    name: "Chatterbox",
    description: "Send {threshold} messages",
    icon: "💬",
    category: "volume",
    tiers: [
      { threshold: 1000, rarity: "common", label: "Bronze" },
      { threshold: 10000, rarity: "uncommon", label: "Silver" },
      { threshold: 50000, rarity: "rare", label: "Gold" },
      { threshold: 100000, rarity: "epic", label: "Platinum" },
      { threshold: 250000, rarity: "legendary", label: "Diamond" },
    ],
    check: (stats) => {
      const tiers = [1000, 10000, 50000, 100000, 250000];
      const tier = tiers.findIndex((t) => stats.total_messages < t);
      const currentTier = tier === -1 ? tiers.length - 1 : Math.max(0, tier - 1);
      const nextThreshold = tier === -1 ? tiers[tiers.length - 1] : tiers[tier];
      return {
        unlocked: stats.total_messages >= tiers[0],
        progress: Math.min(100, (stats.total_messages / nextThreshold) * 100),
        tier: currentTier,
      };
    },
  },
  {
    id: "wordsmith",
    name: "Wordsmith",
    description: "Write {threshold} words",
    icon: "✍️",
    category: "volume",
    tiers: [
      { threshold: 10000, rarity: "common", label: "Bronze" },
      { threshold: 50000, rarity: "uncommon", label: "Silver" },
      { threshold: 100000, rarity: "rare", label: "Gold" },
      { threshold: 500000, rarity: "epic", label: "Platinum" },
      { threshold: 1000000, rarity: "legendary", label: "Diamond" },
    ],
    check: (stats) => {
      const tiers = [10000, 50000, 100000, 500000, 1000000];
      const tier = tiers.findIndex((t) => stats.total_words < t);
      const currentTier = tier === -1 ? tiers.length - 1 : Math.max(0, tier - 1);
      const nextThreshold = tier === -1 ? tiers[tiers.length - 1] : tiers[tier];
      return {
        unlocked: stats.total_words >= tiers[0],
        progress: Math.min(100, (stats.total_words / nextThreshold) * 100),
        tier: currentTier,
      };
    },
  },
  {
    id: "social-butterfly",
    name: "Social Butterfly",
    description: "Chat with {threshold} contacts",
    icon: "🦋",
    category: "volume",
    tiers: [
      { threshold: 10, rarity: "common", label: "Bronze" },
      { threshold: 50, rarity: "uncommon", label: "Silver" },
      { threshold: 100, rarity: "rare", label: "Gold" },
      { threshold: 250, rarity: "epic", label: "Platinum" },
      { threshold: 500, rarity: "legendary", label: "Diamond" },
    ],
    check: (stats) => {
      const tiers = [10, 50, 100, 250, 500];
      const tier = tiers.findIndex((t) => stats.total_contacts < t);
      const currentTier = tier === -1 ? tiers.length - 1 : Math.max(0, tier - 1);
      const nextThreshold = tier === -1 ? tiers[tiers.length - 1] : tiers[tier];
      return {
        unlocked: stats.total_contacts >= tiers[0],
        progress: Math.min(100, (stats.total_contacts / nextThreshold) * 100),
        tier: currentTier,
      };
    },
  },
  {
    id: "shutterbug",
    name: "Shutterbug",
    description: "Share {threshold} photos",
    icon: "📸",
    category: "volume",
    tiers: [
      { threshold: 100, rarity: "common", label: "Bronze" },
      { threshold: 500, rarity: "uncommon", label: "Silver" },
      { threshold: 1000, rarity: "rare", label: "Gold" },
      { threshold: 5000, rarity: "epic", label: "Platinum" },
      { threshold: 10000, rarity: "legendary", label: "Diamond" },
    ],
    check: (_, wrapped) => {
      const tiers = [100, 500, 1000, 5000, 10000];
      const tier = tiers.findIndex((t) => wrapped.total_photos_sent < t);
      const currentTier = tier === -1 ? tiers.length - 1 : Math.max(0, tier - 1);
      const nextThreshold = tier === -1 ? tiers[tiers.length - 1] : tiers[tier];
      return {
        unlocked: wrapped.total_photos_sent >= tiers[0],
        progress: Math.min(100, (wrapped.total_photos_sent / nextThreshold) * 100),
        tier: currentTier,
      };
    },
  },

  // Behavior-Based
  {
    id: "night-owl",
    name: "Night Owl",
    description: "Send 500+ messages between midnight and 5am",
    icon: "🦉",
    category: "behavior",
    rarity: "uncommon",
    check: (_, wrapped) => ({
      unlocked: wrapped.late_night_messages >= 500,
      progress: Math.min(100, (wrapped.late_night_messages / 500) * 100),
    }),
  },
  {
    id: "early-bird",
    name: "Early Bird",
    description: "Send 500+ messages between 5am and 8am",
    icon: "🐦",
    category: "behavior",
    rarity: "uncommon",
    check: (_, wrapped) => ({
      unlocked: wrapped.early_bird_messages >= 500,
      progress: Math.min(100, (wrapped.early_bird_messages / 500) * 100),
    }),
  },
  {
    id: "weekend-warrior",
    name: "Weekend Warrior",
    description: "Send 60%+ of messages on weekends",
    icon: "🎉",
    category: "behavior",
    rarity: "rare",
    check: (_, wrapped) => {
      const total = wrapped.weekend_messages + wrapped.weekday_messages;
      const ratio = total > 0 ? wrapped.weekend_messages / total : 0;
      return {
        unlocked: ratio >= 0.6,
        progress: Math.min(100, (ratio / 0.6) * 100),
      };
    },
  },
  {
    id: "workaholic",
    name: "Workaholic",
    description: "Send 80%+ of messages on weekdays",
    icon: "💼",
    category: "behavior",
    rarity: "rare",
    check: (_, wrapped) => {
      const total = wrapped.weekend_messages + wrapped.weekday_messages;
      const ratio = total > 0 ? wrapped.weekday_messages / total : 0;
      return {
        unlocked: ratio >= 0.8,
        progress: Math.min(100, (ratio / 0.8) * 100),
      };
    },
  },
  {
    id: "speed-demon",
    name: "Speed Demon",
    description: "Average response time under 5 minutes",
    icon: "⚡",
    category: "behavior",
    rarity: "rare",
    check: (_, wrapped) => {
      const avgMins = wrapped.avg_response_time_mins ?? Infinity;
      return {
        unlocked: avgMins > 0 && avgMins <= 5,
        progress: avgMins > 0 ? Math.min(100, (5 / avgMins) * 100) : 0,
      };
    },
  },
  {
    id: "ghost-hunter",
    name: "Ghost Hunter",
    description: "Get ghosted 50+ times (no reply in 24h)",
    icon: "👻",
    category: "behavior",
    rarity: "uncommon",
    check: (_, wrapped) => ({
      unlocked: wrapped.ghost_count >= 50,
      progress: Math.min(100, (wrapped.ghost_count / 50) * 100),
    }),
  },
  {
    id: "double-texter",
    name: "Double Texter",
    description: "Send 100+ double texts",
    icon: "📱",
    category: "behavior",
    rarity: "common",
    check: (_, wrapped) => ({
      unlocked: wrapped.double_texts_sent >= 100,
      progress: Math.min(100, (wrapped.double_texts_sent / 100) * 100),
    }),
  },
  {
    id: "conversation-starter",
    name: "Conversation Starter",
    description: "Start 70%+ of conversations",
    icon: "🎤",
    category: "behavior",
    rarity: "uncommon",
    check: (_, wrapped) => {
      const total = wrapped.you_started_convos + wrapped.they_started_convos;
      const ratio = total > 0 ? wrapped.you_started_convos / total : 0;
      return {
        unlocked: ratio >= 0.7,
        progress: Math.min(100, (ratio / 0.7) * 100),
      };
    },
  },

  // Streak & Consistency
  {
    id: "on-fire",
    name: "On Fire",
    description: "Maintain a {threshold}-day messaging streak",
    icon: "🔥",
    category: "streak",
    tiers: [
      { threshold: 7, rarity: "common", label: "Week" },
      { threshold: 30, rarity: "uncommon", label: "Month" },
      { threshold: 100, rarity: "rare", label: "100 Days" },
      { threshold: 365, rarity: "legendary", label: "Year" },
    ],
    check: (stats) => {
      const tiers = [7, 30, 100, 365];
      const tier = tiers.findIndex((t) => stats.longest_streak_days < t);
      const currentTier = tier === -1 ? tiers.length - 1 : Math.max(0, tier - 1);
      const nextThreshold = tier === -1 ? tiers[tiers.length - 1] : tiers[tier];
      return {
        unlocked: stats.longest_streak_days >= tiers[0],
        progress: Math.min(100, (stats.longest_streak_days / nextThreshold) * 100),
        tier: currentTier,
      };
    },
  },
  {
    id: "marathon-texter",
    name: "Marathon Texter",
    description: "Have a conversation with 100+ messages",
    icon: "🏃",
    category: "streak",
    rarity: "rare",
    check: (_, wrapped) => ({
      unlocked: wrapped.longest_convo_messages >= 100,
      progress: Math.min(100, (wrapped.longest_convo_messages / 100) * 100),
    }),
  },

  // Expression
  {
    id: "emoji-master",
    name: "Emoji Master",
    description: "Use 1000+ emojis in messages",
    icon: "😎",
    category: "expression",
    rarity: "uncommon",
    check: (_, wrapped) => {
      const totalEmojis = wrapped.top_emojis.reduce((sum, [, count]) => sum + count, 0);
      return {
        unlocked: totalEmojis >= 1000,
        progress: Math.min(100, (totalEmojis / 1000) * 100),
      };
    },
  },
  {
    id: "heart-dealer",
    name: "Heart Dealer",
    description: "Send 100+ heart emojis",
    icon: "❤️",
    category: "expression",
    rarity: "common",
    check: (_, wrapped) => {
      const hearts = ["❤️", "💕", "💗", "💖", "💘", "💝", "🥰", "😍", "💓", "💞", "💟", "🩷", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎"];
      const heartCount = wrapped.top_emojis
        .filter(([emoji]) => hearts.includes(emoji))
        .reduce((sum, [, count]) => sum + count, 0);
      return {
        unlocked: heartCount >= 100,
        progress: Math.min(100, (heartCount / 100) * 100),
      };
    },
  },

  // Special & Hidden
  {
    id: "og-texter",
    name: "OG Texter",
    description: "First message sent 5+ years ago",
    icon: "👴",
    category: "special",
    rarity: "legendary",
    check: (stats) => {
      if (!stats.first_message_date) return { unlocked: false, progress: 0 };
      const firstDate = new Date(stats.first_message_date);
      const yearsAgo = (Date.now() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
      return {
        unlocked: yearsAgo >= 5,
        progress: Math.min(100, (yearsAgo / 5) * 100),
      };
    },
  },
  {
    id: "balanced",
    name: "Perfectly Balanced",
    description: "Maintain a 50/50 sent/received ratio (within 5%)",
    icon: "⚖️",
    category: "special",
    rarity: "rare",
    check: (stats) => {
      const total = stats.sent_messages + stats.received_messages;
      if (total === 0) return { unlocked: false, progress: 0 };
      const ratio = stats.sent_messages / total;
      const deviation = Math.abs(ratio - 0.5);
      return {
        unlocked: deviation <= 0.05,
        progress: Math.min(100, ((0.05 - deviation) / 0.05) * 100),
      };
    },
  },
  {
    id: "essay-writer",
    name: "Essay Writer",
    description: "Average message length of 100+ characters",
    icon: "📝",
    category: "special",
    rarity: "rare",
    check: (_, wrapped) => ({
      unlocked: wrapped.avg_message_length >= 100,
      progress: Math.min(100, (wrapped.avg_message_length / 100) * 100),
    }),
  },
  {
    id: "minimalist",
    name: "Minimalist",
    description: "Average message length under 20 characters",
    icon: "✂️",
    category: "special",
    rarity: "common",
    check: (_, wrapped) => ({
      unlocked: wrapped.avg_message_length > 0 && wrapped.avg_message_length < 20,
      progress: wrapped.avg_message_length > 0 && wrapped.avg_message_length < 20 ? 100 : 0,
    }),
  },
  {
    id: "peak-performer",
    name: "Peak Performer",
    description: "Send 500+ messages in your most active month",
    icon: "📈",
    category: "special",
    rarity: "uncommon",
    check: (_, wrapped) => ({
      unlocked: wrapped.most_active_month_count >= 500,
      progress: Math.min(100, (wrapped.most_active_month_count / 500) * 100),
    }),
  },
  {
    id: "group-guru",
    name: "Group Guru",
    description: "Participate in 10+ group chats",
    icon: "👥",
    category: "volume",
    rarity: "uncommon",
    check: (stats) => ({
      unlocked: stats.total_group_chats >= 10,
      progress: Math.min(100, (stats.total_group_chats / 10) * 100),
    }),
  },
  {
    id: "attachment-king",
    name: "Attachment King",
    description: "Send 1000+ attachments",
    icon: "📎",
    category: "volume",
    rarity: "rare",
    check: (stats) => ({
      unlocked: stats.total_attachments >= 1000,
      progress: Math.min(100, (stats.total_attachments / 1000) * 100),
    }),
  },
];

export function computeAchievements(stats: MessageStats, wrapped: WrappedStats): UnlockedAchievement[] {
  return ACHIEVEMENTS.map((def) => {
    const result = def.check(stats, wrapped);
    let currentRarity: Rarity = def.rarity ?? "common";
    let currentTier = 0;

    if (def.tiers && result.tier !== undefined) {
      currentTier = result.unlocked ? result.tier : 0;
      currentRarity = def.tiers[currentTier]?.rarity ?? "common";
    }

    return {
      def,
      unlocked: result.unlocked,
      progress: result.progress,
      currentTier,
      currentRarity,
    };
  });
}

export function getRarityColor(rarity: Rarity): string {
  switch (rarity) {
    case "common":
      return "from-zinc-400 to-zinc-600";
    case "uncommon":
      return "from-emerald-400 to-emerald-600";
    case "rare":
      return "from-blue-400 to-blue-600";
    case "epic":
      return "from-purple-400 to-purple-600";
    case "legendary":
      return "from-amber-400 via-yellow-300 to-amber-500";
  }
}

export function getRarityBorder(rarity: Rarity): string {
  switch (rarity) {
    case "common":
      return "border-zinc-500/50";
    case "uncommon":
      return "border-emerald-500/50";
    case "rare":
      return "border-blue-500/50";
    case "epic":
      return "border-purple-500/50";
    case "legendary":
      return "border-amber-400/70";
  }
}

export function getRarityGlow(rarity: Rarity): string {
  switch (rarity) {
    case "common":
      return "";
    case "uncommon":
      return "shadow-emerald-500/20";
    case "rare":
      return "shadow-blue-500/30";
    case "epic":
      return "shadow-purple-500/40";
    case "legendary":
      return "shadow-amber-400/50";
  }
}
