import { motion } from "framer-motion";
import { ReactNode } from "react";

interface StatRevealProps {
  label: string;
  children: ReactNode;
  delay?: number;
  subtitle?: string;
}

export function StatReveal({ label, children, delay = 0, subtitle }: StatRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.8,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="text-center space-y-4"
    >
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: delay + 0.2 }}
        className="text-muted-foreground text-lg tracking-wide uppercase"
      >
        {label}
      </motion.p>

      <div className="text-7xl md:text-9xl font-bold tracking-tight">{children}</div>

      {subtitle && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: delay + 0.6 }}
          className="text-muted-foreground text-xl"
        >
          {subtitle}
        </motion.p>
      )}
    </motion.div>
  );
}
