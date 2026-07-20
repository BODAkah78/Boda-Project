"use client";

/** Queue-based Web Speech API helper for donation alerts. */
export function speakDonationAlert(text: string, options?: { rate?: number }) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = options?.rate ?? 1;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export function buildDonationSpeech(event: {
  donorName: string;
  amount: number;
  message: string | null;
  currency?: string;
}): string {
  const currency = event.currency ?? "EGP";
  const base = `${event.donorName} tipped ${event.amount} ${currency}`;
  if (event.message?.trim()) {
    return `${base}. ${event.message.trim()}`;
  }
  return base;
}

export function cancelSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
