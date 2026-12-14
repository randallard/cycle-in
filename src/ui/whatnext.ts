// Story O8's What next? card, and story O10's quick start for moving to another device (pure HTML).
import type { DeviceStep, WhatNextEntry } from "../core/whatnext";
import { esc } from "./format";

/** Where the card is: on the board (it can be put away), opened from the top bar (closed again),
 * or on the QuickStart's last screen. */
export type WhatNextPlace = "board" | "opened" | "walk";

export function whatNextHtml(entries: readonly WhatNextEntry[], place: WhatNextPlace): string {
  const rows = entries
    .map(
      (e) => `
      <li class="${e.done ? "done" : ""}">
        <div class="wn-text">
          <b>${esc(e.title)}</b>${e.done ? ' <span class="chip kind">done</span>' : ""}
          <span>${esc(e.blurb)} About ${String(e.minutes)} minutes.</span>
          ${e.needs !== undefined ? `<small>${esc(e.needs)}</small>` : ""}
        </div>
        <button type="button" class="do${e.done ? "" : " primary"}" data-action="whatnext-start" data-qsid="${e.id}" aria-label="${esc(`${e.done ? "Again" : "Start"}: ${e.title}`)}">${e.done ? "Again" : "Start"}</button>
      </li>`
    )
    .join("");
  const foot =
    place === "board"
      ? `<p class="wn-foot"><button type="button" class="do" data-action="whatnext-dismiss">Put this away</button> <small>It's always under <b>What next?</b> at the top.</small></p>`
      : place === "opened"
        ? `<p class="wn-foot"><button type="button" class="do" data-action="whatnext-close">Close</button></p>`
        : "";
  return `
    <section class="what-next" aria-labelledby="wn-title-${place}">
      <h2 id="wn-title-${place}">What next?</h2>
      <p>Short quick starts, whenever you like. Each one can be left and picked up later.</p>
      <ul>${rows}</ul>
      ${foot}
    </section>`;
}

export interface DeviceOpts {
  /** Where this cycle-in is served from, to open on the other device. */
  readonly address: string;
  /** A backup plan is chosen (K1); without one, backing up here sets the recommended one. */
  readonly hasPlan: boolean;
  readonly error: string;
}

const qbtn = (verb: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="device" data-step="${verb}">${esc(label)}</button>`;

/** One step of moving to another device (story O10), in the QuickStart's frame. */
export function deviceHtml(step: DeviceStep, first: boolean, opts: DeviceOpts): string {
  let inner: string;
  switch (step) {
    case "backup":
      inner = `
        <h2>Use cycle-in on another device</h2>
        <p>cycle-in keeps everything in this browser. To use it somewhere else, make a backup here and import it there.</p>
        ${opts.hasPlan ? "" : `<p class="qs-hint">This also sets your backup reminder to the recommended one: by email, once a day. You can change it any time from <b>Back up</b>.</p>`}
        <p class="qs-actions">${qbtn("backup", "Back up this device", true)}${qbtn("next", "I have a recent backup")}</p>`;
      break;
    case "other":
      inner = `
        <h2>On the other device</h2>
        <ol class="qs-steps">
          <li>Open cycle-in at <a href="${esc(opts.address)}">${esc(opts.address)}</a>.</li>
          <li>Skip the background, then choose <b>I'll find my way</b>.</li>
          <li>Press <b>Import bundle…</b> and choose the backup file: it's in the email you sent yourself, or in your synced folder.</li>
        </ol>
        <p>Importing adds what's in the file. It never removes anything already there.</p>
        <p class="qs-actions">${qbtn("next", "Next", true)}</p>`;
      break;
    case "photos":
      inner = `
        <h2>Your photos too?</h2>
        <p>Photos are backed up on their own: they're bigger, and change less often.</p>
        <ol class="qs-steps">
          <li>Here, open <b>Background…</b> and choose <b>Back up photos</b>.</li>
          <li>On the other device, import that file with <b>Import bundle…</b> too. It asks which style to use there.</li>
        </ol>
        <p class="qs-actions">${qbtn("photos", "Open my photos")}${qbtn("next", "Next", true)}</p>`;
      break;
    case "after":
      inner = `
        <h2>That's it</h2>
        <p>The two devices don't keep each other up to date by themselves. Keep backing up the one you use most, and import its newest backup on the other to bring it up to date.</p>
        <p class="qs-actions">${qbtn("finish", "Done", true)}</p>`;
      break;
  }
  const err = opts.error !== "" ? `<p class="status error" role="alert">${esc(opts.error)}</p>` : "";
  const back = first ? "" : qbtn("back", "← Back");
  return `
    <div class="board quickstart">
      <div class="top"><h1>cycle-in</h1><span class="date">Another device</span><nav>${back}${qbtn("close", "Close")}</nav></div>
      <section class="qs-card" aria-live="polite">${inner}${err}</section>
    </div>`;
}
