import { motion } from "framer-motion";

interface EmojiRainProps {
  emojis: [string, number][];
}

export function EmojiRain({ emojis }: EmojiRainProps) {
  const allEmojis = emojis
    .flatMap(([emoji, count]) => Array(Math.min(count, 10)).fill(emoji))
    .slice(0, 30);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {allEmojis.map((emoji, i) => (
        <motion.div
          key={i}
          initial={{
            opacity: 0,
            y: -100,
            x: Math.random() * (typeof window !== "undefined" ? window.innerWidth : 1000),
            rotate: Math.random() * 360,
          }}
          animate={{
            opacity: [0, 1, 1, 0],
            y: typeof window !== "undefined" ? window.innerHeight + 100 : 1000,
            rotate: Math.random() * 720,
          }}
          transition={{
            duration: 4 + Math.random() * 3,
            delay: Math.random() * 2,
            ease: "linear",
            repeat: Infinity,
            repeatDelay: Math.random() * 2,
          }}
          className="absolute text-4xl md:text-6xl"
          style={{ left: `${Math.random() * 100}%` }}
        >
          {emoji}
        </motion.div>
      ))}
    </div>
  );
}
