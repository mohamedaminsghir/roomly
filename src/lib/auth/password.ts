import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export type PasswordPolicyResult = { valid: boolean; reason?: "tooShort" | "weak" };

/**
 * Password policy: at least 8 characters, mixing letters and digits.
 * Stronger than the legacy app, still friendly for internal tools.
 */
export function checkPasswordPolicy(password: string): PasswordPolicyResult {
  if (password.length < 8) return { valid: false, reason: "tooShort" };
  const hasLetter = /[a-zA-Z\u0600-\u06FF]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  if (!hasLetter || !hasDigit) return { valid: false, reason: "weak" };
  return { valid: true };
}

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnopqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "@#%*+?!";

/** Cryptographically random password generator (no ambiguous characters). */
export function generatePassword(length = 12): string {
  const pools = [UPPER, LOWER, DIGITS, SYMBOLS];
  const all = pools.join("");
  const random = (max: number) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  };
  let out: string[] = pools.map((p) => p[random(p.length)]);
  while (out.length < length) out.push(all[random(all.length)]);
  // Fisher-Yates shuffle so the pattern positions are not predictable
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join("");
}

/** Neutral username generator: e.g. "rly.ab12" */
export function generateUsername(): string {
  const letters = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const random = (max: number) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  };
  let code = "";
  for (let i = 0; i < 2; i++) code += letters[random(letters.length)];
  let nums = "";
  for (let i = 0; i < 4; i++) nums += digits[random(digits.length)];
  return `rly.${code}${nums}`;
}
