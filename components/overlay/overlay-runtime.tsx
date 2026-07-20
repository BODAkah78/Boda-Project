"use client";

import { DonationAlert } from "@/components/overlay/donation-alert";
import { usePusherChannel } from "@/hooks/use-pusher-channel";
import type { NewDonationEvent } from "@/lib/donation-events";
import { buildDonationSpeech, cancelSpeech, speakDonationAlert } from "@/lib/tts";
import { useCallback, useEffect, useRef, useState } from "react";

const DISPLAY_MS = 9000;

export function OverlayRuntime({
  streamerId,
  overlayToken,
  ttsEnabled,
}: {
  streamerId: string;
  overlayToken: string;
  ttsEnabled: boolean;
}) {
  const queueRef = useRef<NewDonationEvent[]>([]);
  const busyRef = useRef(false);
  const [current, setCurrent] = useState<NewDonationEvent | null>(null);
  const [visible, setVisible] = useState(false);

  const processQueue = useCallback(async () => {
    if (busyRef.current) return;
    const next = queueRef.current.shift();
    if (!next) return;

    busyRef.current = true;
    setCurrent(next);
    setVisible(true);

    if (ttsEnabled) {
      await speakDonationAlert(buildDonationSpeech(next));
    }

    await new Promise((r) => setTimeout(r, DISPLAY_MS));
    setVisible(false);
    await new Promise((r) => setTimeout(r, 400));
    setCurrent(null);
    busyRef.current = false;
    void processQueue();
  }, [ttsEnabled]);

  const enqueue = useCallback(
    (event: NewDonationEvent) => {
      queueRef.current.push(event);
      void processQueue();
    },
    [processQueue]
  );

  const { connectionState, configured } = usePusherChannel({
    streamerId,
    overlayToken,
    enabled: true,
    onDonation: enqueue,
  });

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.background;
    const prevBody = body.style.background;
    html.style.background = "transparent";
    body.style.background = "transparent";
    body.classList.add("overlay-browser-source");
    return () => {
      html.style.background = prevHtml;
      body.style.background = prevBody;
      body.classList.remove("overlay-browser-source");
      cancelSpeech();
    };
  }, []);

  return (
    <div className="relative flex min-h-screen w-full items-end justify-center bg-transparent p-6 sm:justify-start sm:p-10">
      <DonationAlert event={current} visible={visible} />

      {/* Tiny status for OBS preview — invisible on pure green/transparent capture */}
      <div className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/50 px-2 py-1 text-[10px] text-zinc-500">
        {!configured
          ? "Pusher not configured"
          : connectionState === "connected"
            ? "Live"
            : connectionState}
      </div>
    </div>
  );
}
