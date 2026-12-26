// Story A1: things someone is offered to add, each to tick and change before any of it is added.
import { MAX_NAME, type HandedItem } from "../core/handover";
import { MAX_HOWTO } from "../core/howto";
import type { Proposed } from "../core/proposed";
import { esc, howtoHtml, oftenText } from "./format";
import { howOftenHtml } from "./itemform";

/** The button that adds them: how many are ticked, of how many. */
export const addLabel = (ticked: number, of: number): string =>
  ticked === 0 ? "None ticked" : of === 1 ? "Add it" : ticked === of ? `Add all ${String(ticked)}` : `Add ${String(ticked)}`;

/** `items`: the ones not here already. With only one there's nothing to pick between, so no tick. */
export function proposedItemsHtml(p: Proposed, items: readonly HandedItem[]): string {
  return `<ul class="mine proposed">${items.map((i) => `<li>${p.changing === i.id ? changeHtml(i) : rowHtml(i, !p.off.includes(i.id), items.length > 1)}</li>`).join("")}</ul>`;
}

function rowHtml(i: HandedItem, on: boolean, tickable: boolean): string {
  const name = esc(i.name);
  const words = `<span class="name"><b>${name}</b><small>${esc(oftenText(i.cadence))}</small></span>`;
  return `<div class="offer">${tickable ? `<label><input type="checkbox" data-proposed="${esc(i.id)}"${on ? " checked" : ""} />${words}</label>` : words}<button class="do" type="button" data-action="proposed-change" data-item="${esc(i.id)}" aria-label="Change ${name}">Change…</button></div>${howtoHtml(i.howto)}`;
}

function changeHtml(i: HandedItem): string {
  return `<form class="itemform" data-form="proposed" data-item="${esc(i.id)}">
              <label class="what">What is it? <input type="text" name="name" required maxlength="${String(MAX_NAME)}" autocomplete="off" value="${esc(i.name)}" /></label>
              ${howOftenHtml(i.cadence)}
              <label>How do you do it? <textarea name="howto" rows="3" maxlength="${String(MAX_HOWTO)}">${esc(i.howto ?? "")}</textarea></label>
              <p class="form-error" role="alert"></p>
              <p class="form-actions"><button class="do primary" type="submit">Keep the change</button><button class="do" type="button" data-action="proposed-cancel" data-item="${esc(i.id)}">Cancel</button></p>
            </form>`;
}
