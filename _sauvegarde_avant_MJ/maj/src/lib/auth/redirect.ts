/**
 * Safe post-login redirect paths (open-redirect hardening).
 * A value is accepted only when it is an internal, forward-only path:
 *   - must start with a single "/"
 *   - must not start with "//" (protocol-relative → external host)
 *   - must not contain backslashes ("\ / http://evil.com" tricks some browsers)
 *   - must not be a data/blob target and must not try to change the scheme
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0 || value.length > 512) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.startsWith("/\\")) return null;
  if (value.includes("\\")) return null;
  if (value.includes(":")) return null;
  return value;
}
