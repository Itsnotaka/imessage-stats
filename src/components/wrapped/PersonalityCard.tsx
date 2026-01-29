import { motion } from "framer-motion";

interface PersonalityCardProps {
  personality: string;
  lateNight: number;
  earlyBird: number;
  weekend: number;
  weekday: number;
}

const personalityEmojis: Record<string, string> = {
  "The Night Owl": "🦉",
  "The Early Bird": "🐦",
  "The Weekend Warrior": "🎉",
  "The Conversation Starter": "💬",
  "The Responder": "📱",
  "The Balanced Texter": "⚖️",
};

const personalityDescriptions: Record<string, string> = {
  "The Night Owl":
    "You come alive when the world sleeps. Your best conversations happen after midnight.",
  "The Early Bird": "Rise and shine! You get your texting done before most people wake up.",
  "The Weekend Warrior":
    "Weekends are your time to connect. Saturday and Sunday are your texting prime time.",
  "The Conversation Starter":
    "You're the one who keeps relationships alive. You reach out first, and people love you for it.",
  "The Responder": "You're always there when people need you. Quick to reply, reliable as ever.",
  "The Balanced Texter": "Perfect harmony. You text consistently throughout the day and week.",
};

export function PersonalityCard({
  personality,
  lateNight,
  earlyBird,
  weekend,
  weekday,
}: PersonalityCardProps) {
  const emoji = personalityEmojis[personality] || "💫";
  const description = personalityDescriptions[personality] || "You have a unique texting style!";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
        className="text-8xl md:text-9xl"
      >
        {emoji}
      </motion.div>

      <div className="space-y-4">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="text-4xl md:text-5xl font-bold text-gradient"
        >
          {personality}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="text-muted-foreground text-lg max-w-md mx-auto"
        >
          {description}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 0.5 }}
        className="grid grid-cols-2 gap-4 max-w-sm mx-auto"
      >
        <div className="bg-white/5 rounded-xl p-4">
          <p className="text-2xl font-bold text-gradient-purple">{lateNight.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Late night texts</p>
        </div>
        <div className="bg-white/5 rounded-xl p-4">
          <p className="text-2xl font-bold text-gradient-orange">{earlyBird.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Early bird texts</p>
        </div>
        <div className="bg-white/5 rounded-xl p-4">
          <p className="text-2xl font-bold text-gradient-pink">{weekend.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Weekend texts</p>
        </div>
        <div className="bg-white/5 rounded-xl p-4">
          <p className="text-2xl font-bold text-gradient-blue">{weekday.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Weekday texts</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
