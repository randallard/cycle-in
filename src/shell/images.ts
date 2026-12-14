import { fitWithin, toneOf } from "../core/backdrop";
import type { Size, Tone } from "../core/backdrop";

/**
 * Reading a photo into something cycle-in can keep (shell, story M1): decoded on the device,
 * turned upright, resized to at most MAX_SIDE on its long side, re-encoded as JPEG, and its tone
 * measured for the frosted panels (ADR-0032). Nothing leaves the device. Drawing it anew is also
 * what takes out its location and every other piece of metadata (story W3): a canvas keeps pixels only.
 */
export interface ReadPhoto {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  readonly tone: Tone;
}

const QUALITY = 0.85;

function canvasOf(s: Size): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = s.width;
  canvas.height = s.height;
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("This browser can't draw images.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Transparent parts become black, as they do in the JPEG.
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, s.width, s.height);
  return { canvas, ctx };
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b === null) reject(new Error("The photo couldn't be saved."));
        else resolve(b);
      },
      "image/jpeg",
      QUALITY
    );
  });
}

/** Decode, turn upright, resize, and sample. Rejects with a message fit for the person. */
export async function readPhoto(file: Blob, maxSide?: number): Promise<ReadPhoto> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser can't read that file as a photo. A JPEG, PNG or WebP works everywhere.");
  }
  try {
    const size = fitWithin({ width: bitmap.width, height: bitmap.height }, maxSide);
    const { canvas, ctx } = canvasOf(size);
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    // Every pixel of the kept copy: the panels' blur is small now (ADR-0032), so no averaging is
    // assumed. Nothing blurred can be lighter or darker than this.
    const tone = toneOf(ctx.getImageData(0, 0, size.width, size.height).data);
    return { blob: await toJpeg(canvas), width: size.width, height: size.height, tone };
  } finally {
    bitmap.close();
  }
}

export type LinkResult =
  /** Fetched and kept: a copy of its own. */
  | { readonly kind: "copied"; readonly photo: ReadPhoto }
  /** The host won't share the image with another site, but it shows from its link. */
  | { readonly kind: "link-only"; readonly width: number; readonly height: number }
  /** The link opens a web page, not an image. */
  | { readonly kind: "page" }
  | { readonly kind: "failed"; readonly why: string };

/** Load an image the way an `<img>` does (no CORS): only its size can be learned. */
function probe(url: string): Promise<Size | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      resolve(img.naturalWidth > 0 ? { width: img.naturalWidth, height: img.naturalHeight } : undefined);
    };
    img.onerror = () => {
      resolve(undefined);
    };
    img.src = url;
  });
}

/** Fetch a pasted image link and keep a copy, or say why not. */
export async function readLink(url: string): Promise<LinkResult> {
  let res: Response;
  try {
    res = await fetch(url, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" });
  } catch {
    // The host doesn't let other sites read it (no CORS), or it's unreachable. An <img> can still
    // show it if it's an image at all.
    const size = await probe(url);
    return size !== undefined
      ? { kind: "link-only", ...size }
      : { kind: "failed", why: "That link didn't load as an image. Check it opens a photo on its own." };
  }
  if (!res.ok) return { kind: "failed", why: `That link answered ${String(res.status)}. It may have expired.` };
  const type = res.headers.get("content-type") ?? "";
  if (type.startsWith("text/html")) return { kind: "page" };
  try {
    return { kind: "copied", photo: await readPhoto(await res.blob()) };
  } catch (e) {
    return { kind: "failed", why: e instanceof Error ? e.message : "That link isn't a photo this browser can read." };
  }
}

/** A photo as base64 text, for the photos file (story M4). */
export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(bin);
}

/** The photo back from base64 text. Throws on text that isn't base64. */
export function base64ToBlob(text: string, type = "image/jpeg"): Blob {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}
