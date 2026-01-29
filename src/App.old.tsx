import { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import {
  WrappedSlide,
  AnimatedNumber,
  StatReveal,
  EmojiRain,
  ProgressBar,
  WordCloud,
  HourChart,
  PersonalityCard,
  TopContactCard,
} from "./components/wrapped";
import { usePermissions, useStats, useMostUsedWords, openSystemPreferences } from "./lib/queries";

type SlideType =
  | "intro"
  | "total-messages"
  | "top-contact"
  | "personality"
  | "emojis"
  | "words"
  | "time-of-day"
  | "sent-vs-received"
  | "photos"
  | "finale";

const SLIDES: SlideType[] = [
  "intro",
  "total-messages",
  "top-contact",
  "personality",
  "emojis",
  "words",
  "time-of-day",
  "sent-vs-received",
  "photos",
  "finale",
];

export default function App() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPresenting, setIsPresenting] = useState(false);
  const queryClient = useQueryClient();

  const { data: permissions, isLoading: permLoading } = usePermissions();
  const canFetchStats = permissions?.has_full_disk_access && permissions?.chat_db_exists;
  const { data: statsData, isLoading: statsLoading } = useStats(!!canFetchStats);
  const { data: words } = useMostUsedWords(!!canFetchStats && isPresenting, 30);

  const nextSlide = useCallback(() => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    }
  }, [currentSlide]);

  const prevSlide = useCallback(() => {
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  }, [currentSlide]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPresenting) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevSlide();
      } else if (e.key === "Escape") {
        setIsPresenting(false);
        setCurrentSlide(0);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPresenting, nextSlide, prevSlide]);

  const handleClick = (e: React.MouseEvent) => {
    if (!isPresenting) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x > rect.width / 2) {
      nextSlide();
    } else {
      prevSlide();
    }
  };

  if (permLoading || (canFetchStats && statsLoading)) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center space-y-4"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 mx-auto border-2 border-primary border-t-transparent rounded-full"
          />
          <p className="text-muted-foreground">Loading your messages...</p>
        </motion.div>
      </div>
    );
  }

  if (permissions && !permissions.chat_db_exists) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <div className="text-center space-y-4 max-w-md">
          <p className="text-6xl">📱</p>
          <h1 className="text-2xl font-bold">No Messages Found</h1>
          <p className="text-muted-foreground">
            iMessage database not found. Make sure iMessage is configured on this Mac.
          </p>
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ["permissions"] })}
            className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (permissions && !permissions.has_full_disk_access) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <div className="text-center space-y-6 max-w-md">
          <p className="text-6xl">🔐</p>
          <h1 className="text-2xl font-bold">Permission Required</h1>
          <p className="text-muted-foreground">
            Full Disk Access is needed to read your message history and create your Wrapped.
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={openSystemPreferences}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
            >
              Open Settings
            </button>
            <button
              onClick={() => queryClient.invalidateQueries({ queryKey: ["permissions"] })}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!statsData) return null;

  const { stats, wrapped, hourly } = statsData;

  if (!isPresenting) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <div className="absolute inset-0 gradient-mesh" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 text-center space-y-8 max-w-lg"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-8xl"
          >
            💬
          </motion.div>

          <div className="space-y-4">
            <h1 className="text-5xl md:text-6xl font-bold text-gradient">Your iMessage Wrapped</h1>
            <p className="text-xl text-muted-foreground">
              Discover your texting personality, top contacts, and more
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="space-y-4"
          >
            <button
              onClick={() => setIsPresenting(true)}
              className="group relative px-8 py-4 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 rounded-full font-semibold text-lg transition-transform hover:scale-105 active:scale-95"
            >
              <span className="relative z-10">Start Your Wrapped</span>
            </button>

            <p className="text-sm text-muted-foreground">
              {stats.total_messages.toLocaleString()} messages analyzed
            </p>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  const slideType = SLIDES[currentSlide];

  return (
    <div onClick={handleClick} className="cursor-pointer select-none">
      <ProgressBar current={currentSlide} total={SLIDES.length} />

      <AnimatePresence mode="wait">
        {slideType === "intro" && (
          <WrappedSlide key="intro" gradient="purple">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="text-center space-y-6"
            >
              <p className="text-2xl text-muted-foreground">Let's dive into</p>
              <h1 className="text-6xl md:text-8xl font-bold text-gradient">Your Year in Texts</h1>
              <p className="text-xl text-muted-foreground">Tap to continue →</p>
            </motion.div>
          </WrappedSlide>
        )}

        {slideType === "total-messages" && (
          <WrappedSlide key="total" gradient="blue">
            <StatReveal label="This year you sent">
              <span className="text-gradient-blue">
                <AnimatedNumber value={stats.total_messages} />
              </span>
            </StatReveal>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="text-center text-xl text-muted-foreground mt-8"
            >
              messages. That's a lot of conversations.
            </motion.p>
          </WrappedSlide>
        )}

        {slideType === "top-contact" && wrapped.top_contact_name && (
          <WrappedSlide key="top-contact" gradient="pink">
            <TopContactCard
              name={wrapped.top_contact_name}
              messages={wrapped.top_contact_messages}
            />
          </WrappedSlide>
        )}

        {slideType === "personality" && (
          <WrappedSlide key="personality" gradient="purple">
            <PersonalityCard
              personality={wrapped.texting_personality}
              lateNight={wrapped.late_night_messages}
              earlyBird={wrapped.early_bird_messages}
              weekend={wrapped.weekend_messages}
              weekday={wrapped.weekday_messages}
            />
          </WrappedSlide>
        )}

        {slideType === "emojis" && wrapped.top_emojis.length > 0 && (
          <WrappedSlide key="emojis" gradient="orange">
            <EmojiRain emojis={wrapped.top_emojis} />
            <div className="text-center space-y-8 relative z-10">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xl text-muted-foreground"
              >
                Your top emojis
              </motion.p>
              <div className="flex justify-center gap-6">
                {wrapped.top_emojis.slice(0, 5).map(([emoji, count], i) => (
                  <motion.div
                    key={emoji}
                    initial={{ scale: 0, y: 50 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.1, type: "spring" }}
                    className="text-center"
                  >
                    <span className="text-6xl md:text-7xl block mb-2">{emoji}</span>
                    <span className="text-sm text-muted-foreground">{count.toLocaleString()}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </WrappedSlide>
        )}

        {slideType === "words" && words && words.length > 0 && (
          <WrappedSlide key="words" gradient="green">
            <div className="space-y-8">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-xl text-muted-foreground"
              >
                Your most used words
              </motion.p>
              <WordCloud words={words} />
            </div>
          </WrappedSlide>
        )}

        {slideType === "time-of-day" && hourly.length > 0 && (
          <WrappedSlide key="time" gradient="cyan">
            <HourChart data={hourly} peakHour={wrapped.peak_hour} />
          </WrappedSlide>
        )}

        {slideType === "sent-vs-received" && (
          <WrappedSlide key="sent-received" gradient="blue">
            <div className="space-y-8 text-center">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xl text-muted-foreground"
              >
                Your conversation balance
              </motion.p>

              <div className="grid grid-cols-2 gap-8">
                <motion.div
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3, duration: 0.6 }}
                  className="space-y-2"
                >
                  <p className="text-5xl md:text-6xl font-bold text-gradient-green">
                    <AnimatedNumber value={stats.sent_messages} />
                  </p>
                  <p className="text-muted-foreground">sent</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5, duration: 0.6 }}
                  className="space-y-2"
                >
                  <p className="text-5xl md:text-6xl font-bold text-gradient-purple">
                    <AnimatedNumber value={stats.received_messages} />
                  </p>
                  <p className="text-muted-foreground">received</p>
                </motion.div>
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
                className="text-muted-foreground"
              >
                {stats.sent_messages > stats.received_messages
                  ? "You're doing the heavy lifting in your convos!"
                  : "Your friends really love talking to you!"}
              </motion.p>
            </div>
          </WrappedSlide>
        )}

        {slideType === "photos" && (
          <WrappedSlide key="photos" gradient="pink">
            <StatReveal label="Photos shared">
              <span className="text-gradient-pink">
                <AnimatedNumber value={wrapped.total_photos_sent} />
              </span>
            </StatReveal>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="text-center mt-8 space-y-2"
            >
              <p className="text-xl text-muted-foreground">moments captured and shared</p>
              <div className="flex justify-center gap-2 text-4xl">
                {["📸", "🖼️", "🎞️"].map((e, i) => (
                  <motion.span
                    key={e}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 2 + i * 0.1, type: "spring" }}
                  >
                    {e}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          </WrappedSlide>
        )}

        {slideType === "finale" && (
          <WrappedSlide key="finale" gradient="purple">
            <div className="text-center space-y-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="text-8xl"
              >
                🎉
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-5xl md:text-6xl font-bold text-gradient"
              >
                That's a Wrap!
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="text-xl text-muted-foreground max-w-md mx-auto"
              >
                Thanks for reliving your year in texts. Keep those conversations going!
              </motion.p>

              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPresenting(false);
                  setCurrentSlide(0);
                }}
                className="px-8 py-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
              >
                Watch Again
              </motion.button>
            </div>
          </WrappedSlide>
        )}
      </AnimatePresence>

      <div className="fixed bottom-6 left-0 right-0 flex justify-center gap-4 text-sm text-muted-foreground z-50">
        <span>← →</span>
        <span>or tap to navigate</span>
        <span>ESC to exit</span>
      </div>
    </div>
  );
}
