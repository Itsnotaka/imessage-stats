import { motion } from "framer-motion";

interface WordCloudProps {
  words: { word: string; count: number }[];
}

export function WordCloud({ words }: WordCloudProps) {
  const maxCount = Math.max(...words.map((w) => w.count));

  return (
    <div className="flex flex-wrap justify-center gap-3 md:gap-4">
      {words.slice(0, 20).map((item, i) => {
        const scale = 0.6 + (item.count / maxCount) * 0.8;
        const colors = [
          "text-gradient-blue",
          "text-gradient-purple",
          "text-gradient-pink",
          "text-gradient-orange",
          "text-gradient-green",
        ];
        const colorClass = colors[i % colors.length];

        return (
          <motion.span
            key={item.word}
            initial={{ opacity: 0, scale: 0, rotate: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{
              duration: 0.5,
              delay: i * 0.05,
              type: "spring",
              stiffness: 200,
            }}
            className={`font-bold ${colorClass}`}
            style={{ fontSize: `${scale * 2}rem` }}
          >
            {item.word}
          </motion.span>
        );
      })}
    </div>
  );
}
