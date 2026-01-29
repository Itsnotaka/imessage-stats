import { motion } from "framer-motion";

interface HourChartProps {
  data: { hour: number; count: number }[];
  peakHour: number;
}

export function HourChart({ data, peakHour }: HourChartProps) {
  const maxCount = Math.max(...data.map((d) => d.count));

  const formatHour = (hour: number) => {
    if (hour === 0) return "12am";
    if (hour === 12) return "12pm";
    return hour < 12 ? `${hour}am` : `${hour - 12}pm`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-center gap-1 h-48">
        {data.map((item, i) => {
          const height = (item.count / maxCount) * 100;
          const isPeak = item.hour === peakHour;

          return (
            <motion.div
              key={item.hour}
              initial={{ height: 0 }}
              animate={{ height: `${height}%` }}
              transition={{
                duration: 0.8,
                delay: i * 0.03,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`w-3 md:w-4 rounded-t-sm ${
                isPeak
                  ? "bg-gradient-to-t from-pink-500 to-purple-500"
                  : "bg-gradient-to-t from-blue-600/60 to-purple-500/60"
              }`}
            />
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.5 }}
        className="text-center"
      >
        <p className="text-muted-foreground text-sm uppercase tracking-wide mb-2">
          You text the most at
        </p>
        <p className="text-4xl md:text-5xl font-bold text-gradient-purple">
          {formatHour(peakHour)}
        </p>
      </motion.div>
    </div>
  );
}
