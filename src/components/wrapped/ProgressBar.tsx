import { motion } from "framer-motion";

interface ProgressBarProps {
  current: number;
  total: number;
}

export function ProgressBar({ current, total }: ProgressBarProps) {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-4 drag-region">
      <div className="flex gap-1 max-w-md mx-auto">
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} className="flex-1 h-1 rounded-full bg-white/20 overflow-hidden">
            <motion.div
              initial={{ width: i < current ? "100%" : "0%" }}
              animate={{ width: i <= current ? "100%" : "0%" }}
              transition={{ duration: i === current ? 5 : 0.3, ease: "linear" }}
              className="h-full bg-white rounded-full"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
