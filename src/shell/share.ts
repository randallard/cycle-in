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
