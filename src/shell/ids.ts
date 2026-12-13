/** A new random id (RFC 4122 version 4). `crypto.randomUUID` exists only in a secure context, and
 * the app is also opened over plain http on the home network (a phone trying the dev server), where
 * it's undefined and every write failed (2026-12-13). `getRandomValues` is available either way. */
export function newId(): string {
  if (globalThis.isSecureContext) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40; // version 4
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80; // variant 10xx
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
