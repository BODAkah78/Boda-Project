import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

export function formatEgp(amount: number): string {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEgpPrecise(amount: number): string {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Routes reserved so they never resolve as /[username] tipperIds */
export const RESERVED_PATHS = new Set([
  "api",
  "auth",
  "admin",
  "dashboard",
  "streamer",
  "streamers",
  "leaderboard",
  "legal",
  "banned",
  "contact",
  "onboarding",
  "_next",
  "favicon.ico",
]);
