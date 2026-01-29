import { motion } from "framer-motion";
import { ReactNode } from "react";

interface WrappedSlideProps {
  children: ReactNode;
  gradient?: string;
  className?: string;
}

const gradients = {
  blue: "from-blue-600/20 via-blue-500/10 to-transparent",
  purple: "from-purple-600/20 via-purple-500/10 to-transparent",
  pink: "from-pink-600/20 via-pink-500/10 to-transparent",
  orange: "from-orange-600/20 via-orange-500/10 to-transparent",
  green: "from-green-600/20 via-green-500/10 to-transparent",
  cyan: "from-cyan-600/20 via-cyan-500/10 to-transparent",
};

export function WrappedSlide({ children, gradient = "blue", className = "" }: WrappedSlideProps) {
  const gradientClass = gradients[gradient as keyof typeof gradients] || gradients.blue;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`relative min-h-dvh flex flex-col items-center justify-center p-8 overflow-hidden ${className}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass}`} />
      <div className="absolute inset-0 gradient-mesh" />
      <div className="relative z-10 w-full max-w-2xl mx-auto">{children}</div>
    </motion.div>
  );
}
