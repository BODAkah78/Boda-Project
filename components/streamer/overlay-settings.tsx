"use client";

import { NeonButton } from "@/components/ui/neon-button";
import { usePusherChannel } from "@/hooks/use-pusher-channel";
import type { NewDonationEvent } from "@/lib/donation-events";
import { Check, Copy, ExternalLink, RefreshCw, Volume2 } from "lucide-react";
import { useCallback, useState } from "react";

export function OverlaySettings({
  streamerId,
  initialEnabled,
  initialTtsEnabled,
  initialToken,
  baseUrl,
}: {
  streamerId: string;
  initialEnabled: boolean;
  initialTtsEnabled: boolean;
  initialToken: string | null;
  baseUrl: string;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [ttsEnabled, setTtsEnabled] = useState(initialTtsEnabled);
  const [token, setToken] = useState(initialToken);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastEvent, setLastEvent] = useState<NewDonationEvent | null>(null);

  const overlayUrl = token ? `${baseUrl}/overlay/${token}` : null;

  const { connectionState, configured } = usePusherChannel({
    streamerId,
    enabled: enabled,
    onDonation: (e) => setLastEvent(e),
  });

  const save = useCallback(
    async (patch: {
      obsOverlayEnabled?: boolean;
      ttsEnabled?: boolean;
      rotateToken?: boolean;
    }) => {
      setSaving(true);
      setStatus(null);
      try {
        const res = await fetch("/api/streamer/overlay", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) {
          setStatus(data.error ?? "Failed to save");
          return;
        }
        setEnabled(data.obsOverlayEnabled);
        setTtsEnabled(data.ttsEnabled);
        setToken(data.obsOverlayToken);
        setStatus("Saved");
      } catch {
        setStatus("Network error");
      } finally {
        setSaving(false);
      }
    },
    []
  );

  async function sendTest() {
    setStatus(null);
    const res = await fetch("/api/streamer/overlay/test", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error ?? "Test failed");
      return;
    }
    setStatus(
      data.skipped
        ? "Test queued locally — configure Pusher env to broadcast"
        : "Test alert sent to overlay"
    );
  }

  async function copyUrl() {
    if (!overlayUrl) return;
    await navigator.clipboard.writeText(overlayUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-3 text-sm text-zinc-300">
          <input
            type="checkbox"
            className="accent-neon"
            checked={enabled}
            disabled={saving}
            onChange={(e) => {
              const next = e.target.checked;
              setEnabled(next);
              void save({ obsOverlayEnabled: next });
            }}
          />
          Enable OBS overlay alerts
        </label>
        <label className="flex items-center gap-3 text-sm text-zinc-300">
          <input
            type="checkbox"
            className="accent-neon"
            checked={ttsEnabled}
            disabled={saving}
            onChange={(e) => {
              const next = e.target.checked;
              setTtsEnabled(next);
              void save({ ttsEnabled: next });
            }}
          />
          <Volume2 className="h-4 w-4 text-neon" />
          Text-to-speech (Web Speech API)
        </label>
      </div>

      <div className="rounded-xl border border-neon/20 bg-black/40 p-4">
        <p className="text-xs uppercase tracking-wider text-zinc-500">
          Browser Source URL
        </p>
        {overlayUrl ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="max-w-full flex-1 truncate rounded-lg bg-zinc-900 px-3 py-2 text-xs text-neon">
              {overlayUrl}
            </code>
            <NeonButton size="sm" variant="outline" onClick={() => void copyUrl()}>
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </NeonButton>
            <a href={overlayUrl} target="_blank" rel="noreferrer">
              <NeonButton size="sm" variant="outline">
                <ExternalLink className="h-4 w-4" />
              </NeonButton>
            </a>
          </div>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">
            Enable the overlay to generate a secret URL.
          </p>
        )}
        <p className="mt-3 text-xs text-zinc-500">
          OBS → Sources → Browser → Width 800 · Height 250 · transparent
          background.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <NeonButton
          size="sm"
          onClick={() => void sendTest()}
          disabled={!enabled || saving}
        >
          Send test alert
        </NeonButton>
        <NeonButton
          size="sm"
          variant="outline"
          disabled={saving}
          onClick={() => void save({ rotateToken: true })}
        >
          <RefreshCw className="mr-1 h-3.5 w-3.5" />
          Rotate URL token
        </NeonButton>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-zinc-500">
        <span>
          Pusher:{" "}
          <span className={configured ? "text-emerald-400" : "text-amber-400"}>
            {configured ? connectionState : "not configured"}
          </span>
        </span>
        {lastEvent ? (
          <span className="text-zinc-400">
            Last event: {lastEvent.donorName} · {lastEvent.amount} EGP
          </span>
        ) : null}
        {status ? <span className="text-neon">{status}</span> : null}
      </div>
    </div>
  );
}
