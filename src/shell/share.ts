/** The device's share sheet, for files (shell). Phones and Macs have one; Chrome takes only some kinds
 * of file, so it's asked about these ones. */
export type Shared = "shared" | "cancelled" | "failed" | "unsupported";

export function canShareFiles(files: readonly File[]): boolean {
  return typeof navigator.canShare === "function" && navigator.canShare({ files: [...files] });
}

/** Call it straight from the tap: browsers only open the share sheet for one. */
export async function shareFiles(files: readonly File[], words: { title?: string; text?: string } = {}): Promise<Shared> {
  if (!canShareFiles(files)) return "unsupported";
  try {
    await navigator.share({ files: [...files], ...words });
    return "shared";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "failed";
  }
}

/** Story W18: whether this browser can share words (a message to a partner). */
export function canShareText(): boolean {
  return typeof navigator.share === "function";
}

/** Share a message from the tap, as shareFiles. */
export async function shareText(words: { title?: string; text: string }): Promise<Shared> {
  if (!canShareText()) return "unsupported";
  try {
    await navigator.share(words);
    return "shared";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "failed";
  }
}

/** Copy words to the clipboard; false where the browser won't. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
