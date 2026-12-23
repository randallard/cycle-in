// Story W11 (ADR-0046): adding a key to this device, the same wherever it's offered: under a post's
// preview, at the end of O11, and on O13.
import type { Site } from "../core/site";
import { newKeyUrl, repoName } from "../core/sitekey";
import { esc } from "./format";

/** What this device can do with a key, for the screens that offer one. */
export interface KeyOpts {
  /** The repo this device's key reaches, if it has one for the site. */
  has?: string;
  /** cycle-in is at the site's own address, so it won't keep a key (ADR-0053). */
  same: boolean;
  /** Adding one is open. */
  form?: { error: string; busy: boolean };
}

export const SAME_ADDRESS =
  "cycle-in is at the same address as your site, where the site's pages could read a key, so it won't keep one here. To publish in one tap, give cycle-in an address of its own: see its SETUP guide.";

/** The steps to make a key on GitHub, and the form to paste it in. `cancel`: a button to close it. */
export function keyFormHtml(site: Site, f: { error: string; busy: boolean }, cancel: string, use: "posts" | "shared" = "posts"): string {
  return `
        <ol class="pub-steps">
          <li><a class="do" href="${esc(newKeyUrl(site, use))}" target="_blank" rel="noopener noreferrer">Make a key on GitHub</a>
            <p>The form opens filled in: Contents can read and write, and it expires in 90 days. Change the date if you like.</p></li>
          <li>Under <b>Repository access</b>, choose <b>Only select repositories</b>, and pick <b>${esc(repoName(site))}</b>. Leave everything else as it is.</li>
          <li>Press <b>Generate token</b>, copy it, and paste it here.</li>
        </ol>
        <form data-form="${use === "posts" ? "sitekey" : "sharekey"}" class="itemform">
          <label>The key <input type="password" name="key" autocomplete="off" autocapitalize="off" spellcheck="false" required /></label>
          <p class="form-actions"><button class="do primary" type="submit"${f.busy ? " disabled" : ""}>${f.busy ? "Checking…" : "Save the key"}</button>${cancel}</p>
        </form>
        ${f.error !== "" ? `<p class="status error" role="alert">${esc(f.error)}</p>` : ""}
        <p class="sub">It stays in this browser, on this device. It isn't in your backups, and it can only change ${esc(repoName(site))}. Forget it ${use === "posts" ? "on a post's preview" : "on this page"}, or delete it on GitHub, any time.</p>`;
}
