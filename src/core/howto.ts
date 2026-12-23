// Story S4 (ADR-0063): a few words on how an item is done. Pure.

/** The longest how-to an item can have. */
export const MAX_HOWTO = 300;

/** A how-to, tidied; "" when there's none, and undefined when it isn't one. */
export function cleanHowto(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\r\n?/g, "\n").trim();
  return t.length > MAX_HOWTO ? undefined : t;
}
