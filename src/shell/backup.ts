import type { BackupHow } from "../core/backup";
import { backupFileName, backupSubject } from "../core/backup";
import { shareFiles } from "./share";

/** How a backup went: through the share sheet, saved as a download, or put away by the person. */
export type Sent = "shared" | "saved" | "cancelled";

const SHARE_TEXT = "My cycle-in backup. To restore it, or to bring it to another device, open cycle-in there and import this file.";

/** Story K1 (shell): send the backup file. Where the device can share files (phones, Macs, Chrome
 * on Windows) the share sheet takes it into an email or a folder in a few taps. Elsewhere it's
 * downloaded, and for email a draft to yourself opens, for the file to be attached by hand: an
 * email link can't carry an attachment. */
export async function sendBackup(text: string, how: BackupHow, now: Date): Promise<Sent> {
  const name = backupFileName(now);
  const file = new File([text], name, { type: "application/json" });
  const subject = backupSubject(now);
  const sheet = await shareFiles([file], { title: subject, text: SHARE_TEXT });
  if (sheet === "shared" || sheet === "cancelled") return sheet;
  // No share sheet, or it refused: a download always works.
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  if (how === "email") {
    const mail = document.createElement("a");
    mail.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${SHARE_TEXT}\n\n(Attach ${name}, just downloaded.)`)}`;
    mail.click();
  }
  return "saved";
}
