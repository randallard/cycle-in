/** Story K1's screens (pure): the question that asks for a backup plan, and the line on the board
 * when a backup is due. Buttons carry `data-action="backup-…"`; the form is `data-form="backup"`. */
import type { BackupHow, BackupPlan, BackupSettings } from "../core/backup";
import { CHANGES_PLAN } from "../core/backup";
import { esc } from "./format";

// Ryan's design pass (2026-12-23): both questions stay in view (the schedule matters most), asked as tap
// choices like Add item's, with one plain line about the one chosen.
const HOWS: readonly (readonly [BackupHow, string, string])[] = [
  ["email", "Email it to yourself", "The same email is how you move to another device: open it there and import it."],
  ["folder", "A folder you sync", "Google Drive, iCloud Files, or wherever your files are backed up."],
];

const PLANS: readonly (readonly [BackupPlan, string, string])[] = [
  ["daily", "Once a day", "The first time you open cycle-in each day."],
  ["twice", "Twice a day", "Once before 5 pm, and once after."],
  ["changes", `Every ${String(CHANGES_PLAN)} changes`, `After ${String(CHANGES_PLAN)} Dones, logged times or edits.`],
  ["weekly", "Once a week", "When it's been a week since the last one."],
];

/** The recommended choice in each question. */
const BEST: readonly string[] = ["email", "daily"];

/** Asking for a plan. `current` is set when changing one already chosen. `inWalk`: story O7, the
 * QuickStart's last step, inside its card, where Not now is the walkthrough's own answer. */
export function backupChoiceHtml(current: BackupSettings | undefined, base: string, inWalk = false): string {
  const how = current?.how ?? "email";
  const plan = current?.plan ?? "daily";
  const picks = <T extends string>(name: string, opts: readonly (readonly [T, string, string])[], on: T): string =>
    `<div class="picks">${opts
      .map(
        ([v, label]) =>
          `<label class="pick"><input type="radio" name="${name}" value="${v}"${v === on ? " checked" : ""} /><span>${esc(label)}${
            BEST.includes(v) ? ` <small>recommended</small>` : ""
          }</span></label>`
      )
      .join("")}</div>${opts.map(([v, , says]) => `<p class="says says-${v}">${esc(says)}</p>`).join("")}`;
  return `
    <section class="${inWalk ? "backup-walk" : "backup-choice"}" aria-labelledby="backup-title">
      <h2 id="backup-title">${current === undefined ? "Keep this safe" : "Your backup plan"}</h2>
      <p>Everything in cycle-in lives in this browser, on this device. A lost phone or a cleared browser loses it. A backup is one file, and takes a tap or two.</p>
      <form data-form="backup" class="backup-form">
        <fieldset><legend>How?</legend>${picks("backup-how", HOWS, how)}</fieldset>
        <fieldset><legend>When should I remind you?</legend>${picks("backup-plan", PLANS, plan)}
          <p class="backup-note">Only when something has changed since your last backup.</p></fieldset>
        <p class="backup-actions">
          <button class="do primary" type="submit">Back up now</button>
          ${
            inWalk
              ? `<button type="button" class="do" data-action="qs" data-qs="backup-later">Not now</button>`
              : `<button type="button" class="do" data-action="${current === undefined ? "backup-later" : "backup-cancel"}">${current === undefined ? "Not now" : "Cancel"}</button>`
          }
          <a href="${esc(base)}backup-help.html" target="_blank" rel="noopener">Filing backups in your email</a>
        </p>
      </form>
    </section>`;
}

/** The line on the board when the plan asks for a backup. */
export function backupDueHtml(changes: number): string {
  return `
    <p class="backup-due" role="status">
      <span>${String(changes)} ${changes === 1 ? "change" : "changes"} since your last backup</span>
      <button type="button" class="do primary" data-action="backup-now">Back up now</button>
      <button type="button" class="do" data-action="backup-plan">Change plan</button>
    </p>`;
}
