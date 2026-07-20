/** Simple Arabic/English +18 / vulgar word filter for tip messages */
const BLOCKED = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "dick",
  "pussy",
  "nude",
  "porn",
  "xxx",
  "sex",
  "onlyfans",
  "كس",
  "شرموط",
  "عرص",
  "نيك",
  "زب",
  "طيز",
  "احا",
  "كسك",
];

export function containsProfanity(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return false;

  return BLOCKED.some((word) => {
    if (/[\u0600-\u06FF]/.test(word)) {
      return normalized.includes(word);
    }
    const re = new RegExp(`\\b${word}\\b`, "i");
    return re.test(normalized);
  });
}

export function assertCleanMessage(message: string | undefined | null): string | null {
  if (!message) return null;
  if (containsProfanity(message)) {
    return "Message rejected: inappropriate language is not allowed.";
  }
  return null;
}
