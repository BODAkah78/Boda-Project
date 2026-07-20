"use client";

import type { NewDonationEvent } from "@/lib/donation-events";
import { formatEgpPrecise } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";

export function DonationAlert({
  event,
  visible,
}: {
  event: NewDonationEvent | null;
  visible: boolean;
}) {
  return (
    <AnimatePresence mode="wait">
      {visible && event ? (
        <motion.div
          key={event.donationId}
          initial={{ opacity: 0, y: 80, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -40, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          className="pointer-events-none relative w-full max-w-xl overflow-hidden rounded-2xl border border-neon/50 bg-black/80 px-5 py-4 shadow-[0_0_40px_rgba(168,85,247,0.45)] backdrop-blur-md"
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-neon/20 via-transparent to-fuchsia-500/10"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          />

          <div className="relative flex items-center gap-4">
            <motion.div
              initial={{ rotate: -12, scale: 0.6 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
              className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-neon shadow-[0_0_20px_rgba(168,85,247,0.6)]"
            >
              {event.donorAvatar ? (
                <Image
                  src={event.donorAvatar}
                  alt={event.donorName}
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-zinc-900 font-display text-xl text-neon">
                  {event.donorName.charAt(0).toUpperCase()}
                </div>
              )}
            </motion.div>

            <div className="min-w-0 flex-1">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-neon">
                {event.isTest ? "Test Tip" : "New Tip"}
              </p>
              <p className="mt-1 truncate font-display text-2xl font-bold text-white drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]">
                {event.donorName}
              </p>
              <p className="mt-0.5 font-display text-xl font-semibold text-emerald-400">
                {formatEgpPrecise(event.amount)}
              </p>
              {event.message ? (
                <p className="mt-2 line-clamp-3 text-sm text-zinc-200">
                  “{event.message}”
                </p>
              ) : null}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
