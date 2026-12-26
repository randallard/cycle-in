// Story S1 (ADR-0061): handing a list over, and what opening one shows.
import { MAX_LINK, type HandedList } from "../core/handover";
import { MAX_CATEGORY } from "../core/quickstart";
import { picked, type Proposed } from "../core/proposed";
import { esc, howtoHtml } from "./format";
import { addLabel, proposedItemsHtml } from "./proposed";

/** On the category's page: what goes, who could read it, and the message. */
export function handOverHtml(list: HandedList, message: string, canShare: boolean): string {
  const cat = esc(list.category);
  const long = message.length > MAX_LINK;
  return `
        <div class="share-ask" role="group" aria-label="Hand over ${cat}">
          <p><b>Hand over ${cat}</b> as a copy:</p>
          <ul>${list.items.map((i) => `<li><b>${esc(i.name)}</b>${howtoHtml(i.howto)}</li>`).join("")}</ul>
          <p>They add it to their own cycle-in, and it's theirs from then on. You won't hear what they do. Only what's here and how often goes, so everything starts as not done.</p>
          <p><b>Anyone with the link can read the list,</b> and a sent link can't be taken back. Check that nothing above says when you're away, or where a key is.</p>
          ${
            long
              ? `<p class="status error" role="alert">This list is too long for a link: some apps would cut it short. Move some of it to another category, and hand that over too.</p>`
              : `<pre class="qs-message">${esc(message)}</pre>`
          }
          <p class="pub-actions">${
            long
              ? ""
              : `${canShare ? `<button class="do primary" data-action="hand-send" data-cat="${cat}">Share the message</button>` : ""}<button class="do${canShare ? "" : " primary"}" data-action="hand-copy" data-cat="${cat}">Copy the message</button>`
          }<button class="do" data-action="hand-close">Close</button></p>
        </div>`;
}

/** Where they go, and adding them. It waits while one is being changed, so a change half made isn't lost. */
const addForm = (list: Proposed, adding: number, of: number): string => `<form data-form="handed" class="itemform">
            <label>Put them in <input type="text" name="category" required maxlength="${String(MAX_CATEGORY)}" value="${esc(list.into ?? list.category)}" autocomplete="off" /></label>
            <p class="form-actions"><button class="do primary" type="submit"${adding === 0 ? " disabled" : ""}>${addLabel(adding, of)}</button><a class="do" href="#">No thanks</a></p>
          </form>`;

/** A list a link opened. `have`: the ids already in this cycle-in, which stay as they are. */
export function handedHtml(list: Proposed | undefined, have: ReadonlySet<string>): string {
  const adding = list !== undefined ? picked(list, have).length : 0;
  const fresh = list?.items.filter((i) => !have.has(i.id)) ?? [];
  const old = (list?.items.length ?? 0) - fresh.length;
  const back = (text: string): string => `<p class="form-actions"><a class="do" href="#">${text}</a></p>`;
  const body =
    list === undefined
      ? `<h2 id="handed">This list didn't arrive whole</h2>
          <p>The link may have been cut short on the way. Ask for it again, and open it from the message itself.</p>
          ${back("Go to cycle-in")}`
      : fresh.length === 0
        ? `<h2 id="handed">${esc(list.category)}</h2>
          <p>You already have everything on this list.</p>
          ${back("Go to your list")}`
        : `<h2 id="handed">A list for you: ${esc(list.category)}</h2>
          <p>cycle-in shows what's due and keeps up with what you've done. It's free, with nothing to sign up for.</p>
          ${proposedItemsHtml(list, fresh)}
          ${old > 0 ? `<p>You already have ${String(old)} more from it, which ${old === 1 ? "stays as it is" : "stay as they are"}.</p>` : ""}
          ${list.changing === undefined ? addForm(list, adding, fresh.length) : ""}
          <p class="after">The list is yours: change it now or later, and nothing goes back to whoever sent it. <a href="#kept">Where your things are kept</a></p>`;
  return `
      <div class="board sharing">
        <div class="top"><h1><a href="#">cycle-in</a></h1></div>
        <div class="stack"><section class="sheet opened" aria-labelledby="handed">${body}</section></div>
      </div>`;
}
