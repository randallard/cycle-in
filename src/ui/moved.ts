/** Story W15 (ADR-0053): the notice on the copy left at an old address (pure HTML). It walks the move
 * on this device; the steps tick themselves from what's been backed up. */
import type { Move, MoveFacts } from "../core/moved";
import { esc } from "./format";

const btn = (action: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="${action}">${esc(label)}</button>`;

export interface MovedView {
  address: string;
  facts: MoveFacts;
  move: Move;
  /** Clearing has been asked for, and waits for a yes. */
  asking: boolean;
}

export function movedHtml(v: MovedView): string {
  const link = `<a href="${esc(v.address)}">${esc(v.address)}</a>`;
  if (v.move.empty) {
    return `
    <section class="moved" aria-labelledby="moved-title">
      <h2 id="moved-title">cycle-in has moved</h2>
      <p>It's now at ${link}. Nothing of yours is kept here in this browser, so just open it there.</p>
    </section>`;
  }
  const { facts, move } = v;
  const step = (done: boolean, body: string): string => `<li${done ? ` class="done"` : ""}>${body}</li>`;
  const steps = [
    ...(facts.unfinishedPost ? [step(false, "<b>Save or publish your unfinished post.</b> A backup doesn't have it until then.")] : []),
    move.dataDone
      ? step(true, `<b>Your data is backed up.</b> ${btn("moved-backup", "Back up again")}`)
      : step(false, `<b>Back up your data.</b> ${btn("moved-backup", "Back up my data", true)}`),
    ...(facts.photos === "due"
      ? [step(false, `<b>Back up your photos.</b> They're in a file of their own: <b>Back up photos</b>, under your photos. ${btn("open-background", "Open my photos", true)}`)]
      : facts.photos === "done"
        ? [step(true, "<b>Your photos are backed up.</b>")]
        : []),
    step(
      false,
      `<b>Open cycle-in at its new address:</b> ${link}. On the welcome there, press <b>Import my backup</b> and choose ${facts.photos === "none" ? "your file" : "both files"}. If it opens on your board instead, use <b>Import backup…</b>${facts.photos === "none" ? "" : " once for each"}.`
    ),
    step(
      false,
      `<b>Once it's all there, clear this copy.</b> ${
        move.canClear
          ? v.asking
            ? `Have you opened the new address and seen everything there? This removes cycle-in's log, photos and settings from this browser, at the old address only. Your backup files stay where you saved them.
              <span class="moved-actions">${btn("moved-clear-yes", "Yes, clear this copy")}${btn("moved-clear-no", "Not yet", true)}</span>`
            : btn("moved-clear", "Clear this copy…")
          : "You can do that here when everything above is backed up."
      }`
    ),
  ];
  return `
    <section class="moved" aria-labelledby="moved-title">
      <h2 id="moved-title">cycle-in has moved</h2>
      <p>It's now at ${link}. This copy still works, but it won't be updated, and anything you add here stays here. To move what's in this browser:</p>
      <ol>${steps.join("")}</ol>
      <p class="sub">Your background style, backup plan and ticked quick starts don't come across, so choose them again there. Bookmarks and Home Screen icons need making again too.</p>
    </section>`;
}

/** On every page but the board: a line to the steps. */
export function movedLineHtml(address: string): string {
  return `<p class="moved-line"><b>cycle-in has moved</b> to <a href="${esc(address)}">${esc(address)}</a>. <a href="#">How to move what's here</a></p>`;
}
