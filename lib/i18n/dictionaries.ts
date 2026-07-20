import type { Locale } from "@/lib/i18n/config";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = {
  en,
  ar: ar as Dictionary,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}

/** Dot-path lookup, e.g. t(dict, "nav.dashboard") */
export function translate(
  dict: Dictionary,
  key: string,
  fallback?: string
): string {
  const parts = key.split(".");
  let cur: unknown = dict;
  for (const part of parts) {
    if (typeof cur !== "object" || cur === null || !(part in cur)) {
      return fallback ?? key;
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : fallback ?? key;
}
