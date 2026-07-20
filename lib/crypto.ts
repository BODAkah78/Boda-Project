import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const ENCODING = "hex" as const;

function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;

  if (!key) {
    throw new Error("ENCRYPTION_KEY environment variable is not set");
  }

  if (!/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error(
      "ENCRYPTION_KEY must be a 64-character hex string (32 bytes)"
    );
  }

  return Buffer.from(key, "hex");
}

/**
 * Encrypts a plaintext string using AES-256-GCM.
 * Output format: iv:authTag:ciphertext (all hex-encoded)
 */
export function encrypt(plaintext: string): string {
  if (!plaintext) {
    throw new Error("Cannot encrypt empty plaintext");
  }

  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString(ENCODING),
    authTag.toString(ENCODING),
    encrypted.toString(ENCODING),
  ].join(":");
}

/**
 * Decrypts an AES-256-GCM ciphertext produced by encrypt().
 * Expects format: iv:authTag:ciphertext (all hex-encoded)
 */
export function decrypt(ciphertext: string): string {
  if (!ciphertext) {
    throw new Error("Cannot decrypt empty ciphertext");
  }

  const parts = ciphertext.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid ciphertext format");
  }

  const [ivHex, authTagHex, encryptedHex] = parts;

  if (!ivHex || !authTagHex || !encryptedHex) {
    throw new Error("Invalid ciphertext format: missing components");
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, ENCODING);
  const authTag = Buffer.from(authTagHex, ENCODING);
  const encrypted = Buffer.from(encryptedHex, ENCODING);

  if (iv.length !== IV_LENGTH) {
    throw new Error("Invalid IV length");
  }

  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error("Invalid auth tag length");
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

export type PayoutMethodType =
  | "vodafone_cash"
  | "instapay"
  | "meeza"
  | "bank";

/** Legacy single-method shape (still accepted when decrypting). */
export interface PayoutMethod {
  type: PayoutMethodType;
  details: string;
}

/** Preferred multi-method shape stored as encrypted JSON. */
export type PayoutMethodsBundle = {
  vodafone_cash?: string;
  instapay?: string;
  meeza?: string;
};

export type StoredPayoutPayload =
  | PayoutMethod
  | { methods: PayoutMethodsBundle };

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Encrypts a payout method object for storage.
 * Accepts legacy `{ type, details }` or multi `{ methods: {...} }`.
 */
export function encryptPayoutMethod(
  method: PayoutMethod | { methods: PayoutMethodsBundle }
): string {
  return encrypt(JSON.stringify(method));
}

/**
 * Encrypts the three dashboard payout fields into one encrypted JSON blob.
 */
export function encryptPayoutMethodsBundle(
  methods: PayoutMethodsBundle
): string | null {
  const cleaned: PayoutMethodsBundle = {};
  if (isNonEmptyString(methods.vodafone_cash)) {
    cleaned.vodafone_cash = methods.vodafone_cash.trim();
  }
  if (isNonEmptyString(methods.instapay)) {
    cleaned.instapay = methods.instapay.trim();
  }
  if (isNonEmptyString(methods.meeza)) {
    cleaned.meeza = methods.meeza.trim();
  }

  if (
    !cleaned.vodafone_cash &&
    !cleaned.instapay &&
    !cleaned.meeza
  ) {
    return null;
  }

  return encryptPayoutMethod({ methods: cleaned });
}

/**
 * Decrypts stored payout data into the multi-field bundle used by the dashboard.
 * Legacy `{ type, details }` rows are mapped into the matching field.
 */
export function decryptPayoutMethodsBundle(
  ciphertext: string
): PayoutMethodsBundle {
  const parsed: unknown = JSON.parse(decrypt(ciphertext));

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Invalid payout method payload");
  }

  const obj = parsed as Record<string, unknown>;

  if ("methods" in obj && typeof obj.methods === "object" && obj.methods) {
    const m = obj.methods as Record<string, unknown>;
    return {
      vodafone_cash: isNonEmptyString(m.vodafone_cash)
        ? m.vodafone_cash.trim()
        : undefined,
      instapay: isNonEmptyString(m.instapay) ? m.instapay.trim() : undefined,
      meeza: isNonEmptyString(m.meeza) ? m.meeza.trim() : undefined,
    };
  }

  // Flat multi shape: { vodafone_cash, instapay, meeza }
  if (
    "vodafone_cash" in obj ||
    "instapay" in obj ||
    "meeza" in obj
  ) {
    return {
      vodafone_cash: isNonEmptyString(obj.vodafone_cash)
        ? obj.vodafone_cash.trim()
        : undefined,
      instapay: isNonEmptyString(obj.instapay)
        ? obj.instapay.trim()
        : undefined,
      meeza: isNonEmptyString(obj.meeza) ? obj.meeza.trim() : undefined,
    };
  }

  // Legacy single method
  if ("type" in obj && "details" in obj) {
    const type = obj.type;
    const details = obj.details;
    if (typeof details !== "string") {
      throw new Error("Invalid payout method details");
    }
    const bundle: PayoutMethodsBundle = {};
    if (type === "vodafone_cash") bundle.vodafone_cash = details.trim();
    else if (type === "instapay") bundle.instapay = details.trim();
    else if (type === "meeza" || type === "bank") bundle.meeza = details.trim();
    else throw new Error("Invalid payout method type");
    return bundle;
  }

  throw new Error("Invalid payout method payload");
}

/**
 * Decrypts and parses a stored payout method (legacy single-method API).
 */
export function decryptPayoutMethod(ciphertext: string): PayoutMethod {
  const bundle = decryptPayoutMethodsBundle(ciphertext);

  if (bundle.vodafone_cash) {
    return { type: "vodafone_cash", details: bundle.vodafone_cash };
  }
  if (bundle.instapay) {
    return { type: "instapay", details: bundle.instapay };
  }
  if (bundle.meeza) {
    return { type: "meeza", details: bundle.meeza };
  }

  throw new Error("Invalid payout method payload");
}

/**
 * Encrypts a national ID string for storage.
 */
export function encryptNationalId(nationalId: string): string {
  return encrypt(nationalId);
}

/**
 * Decrypts a stored national ID.
 */
export function decryptNationalId(ciphertext: string): string {
  return decrypt(ciphertext);
}

/**
 * Constant-time string comparison to prevent timing attacks.
 */
export function secureCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);

  if (bufA.length !== bufB.length) {
    return false;
  }

  return timingSafeEqual(bufA, bufB);
}
