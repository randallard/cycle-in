/**
 * WCAG 2.1 contrast arithmetic (pure). Story M1 holds text at AA over a photo, and how far the
 * photo is dimmed or lifted behind the frosted panels is worked out from it (ADR-0032), so the sums
 * live in the core where the property tests can reach them.
 */

/** An sRGB colour, each channel 0–255. */
export type Rgb = readonly [number, number, number];

/** WCAG's AA minimum for normal-size text. */
export const AA = 4.5;

/** `#rrggbb` to channels. Returns undefined for anything else. */
export function parseHex(hex: string): Rgb | undefined {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (m === null) return undefined;
  const [, r = "", g = "", b = ""] = m;
  return [parseInt(r, 16), parseInt(g, 16), parseInt(b, 16)];
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Contrast ratio, 1 to 21, whichever colour is lighter. */
export function contrast(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** `top` laid over `under` at opacity `alpha` (0–1), channel by channel, as the browser blends it. */
export function over(top: Rgb, alpha: number, under: Rgb): Rgb {
  const mix = (t: number, u: number): number => alpha * t + (1 - alpha) * u;
  return [mix(top[0], under[0]), mix(top[1], under[1]), mix(top[2], under[2])];
}
