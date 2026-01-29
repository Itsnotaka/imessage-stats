import { motion } from "framer-motion";
import { AnimatedNumber } from "./AnimatedNumber";

interface TopContactCardProps {
  name: string;
  messages: number;
}

export function TopContactCard({ name, messages }: TopContactCardProps) {
  const formatName = (contact: string) => {
    if (contact.includes("@")) return contact.split("@")[0];
    if (contact.startsWith("+")) {
      const last4 = contact.slice(-4);
      return `***-${last4}`;
    }
    return contact;
  };

  return (
    <div className="space-y-8 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-2"
      >
        <p className="text-muted-foreground text-lg uppercase tracking-wide">
          Your #1 person this year
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <div className="w-32 h-32 md:w-40 md:h-40 mx-auto rounded-full bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 p-1">
          <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
            <span className="text-5xl md:text-6xl">{formatName(name).charAt(0).toUpperCase()}</span>
          </div>
        </div>

        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.8, type: "spring", stiffness: 300 }}
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-gradient-to-r from-pink-500 to-purple-500 text-white text-sm font-bold px-4 py-1 rounded-full"
        >
          #1
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        className="space-y-4"
      >
        <h2 className="text-3xl md:text-4xl font-bold text-gradient">{formatName(name)}</h2>

        <div className="space-y-1">
          <p className="text-6xl md:text-7xl font-bold text-gradient-pink">
            <AnimatedNumber value={messages} />
          </p>
          <p className="text-muted-foreground">messages exchanged</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.5 }}
        className="flex justify-center gap-2"
      >
        {["💬", "❤️", "🔥"].map((emoji, i) => (
          <motion.span
            key={emoji}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1.2 + i * 0.1, type: "spring" }}
            className="text-3xl"
          >
            {emoji}
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
}
