// Story S2 part 2 (ADR-0058, ADR-0059): the Sharing page. Setting up the private repo, syncing, what's
// offered to you, and what you share.
import type { SharedCheckin, SharedOffer } from "../core/shared";
import { NEW_PRIVATE_REPO_URL } from "../core/sharesync";
import { NEW_ORG_URL, membersUrl, peopleUrl, repoUrl, type Site } from "../core/site";
import { repoName } from "../core/sitekey";
import { dayKey } from "../core/time";
import type { ItemState, State } from "../core/types";
import { cadenceLabel, esc, fmtDay, fmtTimeOfDay, howtoHtml } from "./format";
import { SAME_ADDRESS, keyFormHtml } from "./sitekey";

export interface SharingOpts {
  dateStr: string;
  now: Date;
  /** The status line. */
  status: string;
  hasKey: boolean;
  same: boolean;
  keyForm: { error: string; busy: boolean };
  setupError: string;
  syncing: boolean;
  /** When this device last synced, in words. */
  synced?: string;
  trouble?: string;
  /** The private repo a link named, until it's set up. */
  joining?: Site;
  /** The invitation, with this cycle-in's address in it. */
  message: string;
  canShare: boolean;
  /** Category names to pick from when adding an item. */
  categories: readonly string[];
  /** An item picked to share that has a how-to, which is shown first (S4). */
  asking?: ItemState;
}

const WARN =
  "Everyone who can open the repo can read what's shared, and GitHub keeps a copy, even of what you later undo or stop sharing. Its how-to, and your time and notes on it, go too, and a category's name if you share all of it. Nothing else in cycle-in does.";

/** When someone did it: "today at 12:52 PM", or the day it was for and when they said so. */
export function whenDone(c: { at: string; day: string }, now: Date): string {
  const said = dayKey(new Date(c.at));
  const name = (d: string): string => (d === dayKey(now) ? "today" : fmtDay(d));
  return c.day === said ? `${name(c.day)} at ${fmtTimeOfDay(c.at)}` : `${name(c.day)} (added ${name(said)} at ${fmtTimeOfDay(c.at)})`;
}

/** "Last done today at 12:52 PM by Sam", or by you; nothing for an item never done. */
export function lastDoneText(item: ItemState, state: Pick<State, "sharedCheckins">, now: Date): string {
  if (item.lastDoneDay === undefined) return "";
  const by = item.lastDoneBy;
  const c = by !== undefined ? state.sharedCheckins.filter((x) => x.done && x.itemId === item.id && x.by.id === by.id && x.day === item.lastDoneDay).at(-1) : undefined;
  const when = c !== undefined ? whenDone(c, now) : item.lastDoneDay === dayKey(now) ? "today" : fmtDay(item.lastDoneDay);
  return `Last done ${when} by ${by?.name ?? "you"}`;
}

/** What others did, newest first: who, then when. `name` is left out on the item's own page. */
export function othersHtml(all: readonly SharedCheckin[], now: Date, name?: (itemId: string) => string): string {
  return `<ul class="others">${[...all]
    .reverse()
    .slice(0, 10)
    .map(
      (c) =>
        `<li><b>${esc(c.by.name)}</b> ${c.done ? "did" : "logged time on"} ${name !== undefined ? `<b>${esc(name(c.itemId))}</b>` : "this"}${c.minutes !== undefined ? `, ${String(c.minutes)} min` : ""}<span class="when">${esc(whenDone(c, now))}</span>${c.notes !== undefined && c.notes !== "" ? `<span class="note">${esc(c.notes)}</span>` : ""}</li>`
    )
    .join("")}</ul>`;
}

const link = (href: string, text: string): string => `<a class="do" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/** Setting up: making the private repo, or joining the one a link named. */
function setUp(state: State, o: SharingOpts): string {
  const j = o.joining;
  const steps =
    j !== undefined
      ? `<p><b>${esc(j.owner)}</b> would like to share items with you, through a private repo on GitHub. When either of you does one, it's done for both.</p>
          <ol class="pub-steps">
            <li>If you haven't yet, open GitHub's email inviting you to <b>${esc(j.owner)}</b>, and press <b>Join</b>. It helps you make a free account if you need one.</li>
            <li>Come back here, and say who you are.</li>
          </ol>`
      : `<p>Shared items go through a private repo on GitHub that you can both open. When either of you does one, it's done for both.</p>
          <ol class="pub-steps">
            <li>You need a free GitHub organization that you both belong to. ${link(NEW_ORG_URL, "Make an organization")}
              <p>Skip this if you have one, from a site you share.</p></li>
            <li>${link(NEW_PRIVATE_REPO_URL, "Make a private repo")}
              <p>Under <b>Owner</b>, choose the organization. Check it says <b>Private</b>. Leave the rest, and create it.</p></li>
            <li>Paste its address here, and say who you are.</li>
          </ol>`;
  return `
        <section class="panel" aria-labelledby="share-setup">
          <header><h2 id="share-setup">Share items with someone, privately</h2></header>
          ${steps}
          <form data-form="sharing" class="pub-form">
            <label>Private repo's address <input type="url" name="repo" required placeholder="https://github.com/our-farm/our-shared-items" value="${j !== undefined ? esc(repoUrl(j)) : ""}" autocomplete="off" /></label>
            <label>Your name, as they'll see it <input type="text" name="name" required maxlength="80" value="${esc(state.postAuthor ?? "")}" autocomplete="off" /></label>
            <p class="pub-actions"><button class="do primary" type="submit">Next</button></p>
          </form>
          ${o.setupError !== "" ? `<p class="status error" role="alert">${esc(o.setupError)}</p>` : ""}
          <p class="sub">${WARN}</p>
        </section>`;
}

/** Bringing the other person in. Open until someone else has been heard from. */
function inviteHtml(repo: Site, o: SharingOpts, open: boolean): string {
  return `
        <section class="panel">
          <details${open ? " open" : ""}><summary><h2>Invite someone</h2></summary>
          <ol class="pub-steps">
            <li>${link(membersUrl(repo.owner), "Open Member privileges")}
              <p>Once for the organization: under <b>Base permissions</b>, choose <b>Write</b> and confirm. It covers every repo in the organization.</p></li>
            <li>${link(peopleUrl(repo.owner), "Open People on GitHub")}
              <p>Press <b>Invite member</b> and type their email address. Skip this if they've joined.</p></li>
            <li>Send them this message.
              <pre class="qs-message">${esc(o.message)}</pre>
              <p class="pub-actions">${o.canShare ? `<button class="do primary" data-action="sharing-send">Share the message</button>` : ""}<button class="do${o.canShare ? "" : " primary"}" data-action="sharing-copy">Copy the message</button></p></li>
            <li>When they've made their key, approve it: ${link(`https://github.com/organizations/${encodeURIComponent(repo.owner)}/settings/personal-access-token-requests`, "Open Pending requests")}</li>
          </ol></details>
        </section>`;
}

/** What's offered: a category shared as a whole is one card with one yes; other items have one each. */
function offersHtml(state: State, o: SharingOpts): string {
  const about = (f: SharedOffer): string =>
    `${esc(cadenceLabel(f.cadence))}${f.lastDoneDay !== undefined ? `, last done ${esc(f.lastDoneDay === dayKey(o.now) ? "today" : fmtDay(f.lastDoneDay))}` : ""}`;
  // An item you already have asks by itself, since saying yes changes it.
  const groups = new Map<string, SharedOffer[]>();
  const have = new Map<string, SharedOffer[]>();
  const single: SharedOffer[] = [];
  for (const f of state.sharedOffers) {
    if (f.group === undefined) single.push(f);
    else if (f.have === true) have.set(f.group.id, [...(have.get(f.group.id) ?? []), f]);
    else groups.set(f.group.id, [...(groups.get(f.group.id) ?? []), f]);
  }
  const whole = [...groups].map(([id, all]) => {
    const last = all.at(-1);
    const name = last?.group?.name ?? "";
    return `<form data-form="group-accept" data-group="${esc(id)}" class="pub-form" aria-label="${esc(name)}">
            <p><b>${esc(last?.by.name ?? "")}</b> shared all of <b>${esc(name)}</b>, ${all.length === 1 ? "1 item" : `${String(all.length)} items`}:</p>
            <ul>${all.map((f) => `<li><b>${esc(f.name)}</b> <span class="sub">${about(f)}</span>${howtoHtml(f.howto)}</li>`).join("")}</ul>
            <label>Your category for them <input type="text" name="category" required value="${esc(name)}" list="share-cats" autocomplete="off" /></label>
            <p class="sub">What they add to it later joins yours by itself. What you add isn't shared back.</p>
            <p class="pub-actions"><button class="do primary" type="submit">Add ${all.length === 1 ? "it" : "them all"}</button><button class="do" type="button" data-action="group-no" data-group="${esc(id)}">No thanks</button></p>
          </form>`;
  });
  // A list handed over earlier (S1), or from a backup: one yes for those, saying what it changes.
  const both = [...have].flatMap(([id, all]) => {
    const last = all.at(-1);
    if (last === undefined || all.length === 1) {
      single.push(...all);
      return [];
    }
    const name = last.group?.name ?? "";
    const alone = !groups.has(id) && state.joinedGroups[id] === undefined;
    return [
      `<form data-form="share-have" data-group="${esc(id)}" class="pub-form" aria-label="${esc(`${name}, already yours`)}">
            <p><b>${esc(last.by.name)}</b> shared all of <b>${esc(name)}</b>. You already have ${String(all.length)} of its items:</p>
            <ul>${all
              .map((f) => {
                const mine = state.items[f.itemId]?.name;
                return `<li><b>${esc(f.name)}</b> <span class="sub">${about(f)}${mine !== f.name ? `; yours is called ${esc(mine ?? "")}` : ""}</span>${howtoHtml(f.howto)}</li>`;
              })
              .join("")}</ul>
            <p>Share them too, and each is done for both of you when either does it. They stay in your category, and take these names and how often.${alone ? " What they add to it later joins yours by itself." : ""}</p>
            <p class="pub-actions"><button class="do primary" type="submit">Share them too</button><button class="do" type="button" data-action="group-no" data-have="yes" data-group="${esc(id)}">No thanks</button></p>
          </form>`,
    ];
  });
  const each = single.map((f) => {
    const mine = state.items[f.itemId]?.name;
    return `<form data-form="share-accept" data-item="${esc(f.itemId)}" class="pub-form" aria-label="${esc(f.name)}">
            <p><b>${esc(f.by.name)}</b> shared <b>${esc(f.name)}</b>: ${about(f)}.${howtoHtml(f.howto)}</p>
            ${
              f.have === true
                ? `<p>You already have it${mine !== f.name ? `, as <b>${esc(mine ?? "")}</b>` : ""}. Share it too, and it's done for both of you when either does it. It takes their name and how often.</p>`
                : `<label>Your category for it <input type="text" name="category" required list="share-cats" autocomplete="off" /></label>`
            }
            <p class="pub-actions"><button class="do primary" type="submit">${f.have === true ? "Share it too" : "Add it"}</button><button class="do" type="button" data-action="share-no" data-item="${esc(f.itemId)}">No thanks</button></p>
          </form>`;
  });
  return `<section class="panel" aria-labelledby="share-offers"><header><h2 id="share-offers">Shared with you</h2></header>
          ${whole.join("")}${both.join("")}${each.join("")}
          <datalist id="share-cats">${o.categories.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist></section>`;
}

export function sharingHtml(state: State, o: SharingOpts): string {
  const s = state.sharing;
  const items = Object.values(state.items).filter((i) => !i.archived).sort((a, b) => a.name.localeCompare(b.name));
  const shared = items.filter((i) => i.shared === true);
  const others = items.filter((i) => i.shared !== true);
  const body =
    s === undefined
      ? setUp(state, o)
      : `
        <section class="panel" aria-labelledby="share-sync">
          <header><h2 id="share-sync">Sharing through ${esc(repoName(s.repo))}</h2></header>
          ${
            o.same
              ? `<p>${esc(SAME_ADDRESS)}</p>`
              : o.hasKey
                ? `<p>You're <b>${esc(s.me.name)}</b> here. ${o.synced !== undefined ? `Last synced ${esc(o.synced)}.` : "Not synced yet on this visit."}</p>
          ${o.trouble !== undefined ? `<p class="status error" role="alert">${esc(o.trouble)}</p>` : ""}
          <p class="pub-actions"><button class="do primary" data-action="share-sync"${o.syncing ? " disabled" : ""}>${o.syncing ? "Syncing…" : "Sync now"}</button><button class="do" data-action="sharekey-forget">Forget this device's key</button></p>`
                : `<p>This device needs its own key to the private repo.</p>${keyFormHtml(s.repo, o.keyForm, "", "shared")}`
          }
          <p class="sub">${WARN} <a href="${esc(repoUrl(s.repo))}" target="_blank" rel="noopener noreferrer">See the repo</a></p>
          <p class="pub-actions"><button class="do" data-action="sharing-off">Stop using this repo</button></p>
        </section>
        ${o.hasKey && !o.same ? inviteHtml(s.repo, o, state.sharedCheckins.length === 0 && state.sharedOffers.length === 0) : ""}
        ${state.sharedOffers.length > 0 ? offersHtml(state, o) : ""}
        ${state.sharedCheckins.length > 0 ? `<section class="panel" aria-labelledby="share-recent"><header><h2 id="share-recent">What others did</h2></header>${othersHtml(state.sharedCheckins, o.now, (id) => state.items[id]?.name ?? "")}</section>` : ""}
        <section class="panel" aria-labelledby="share-items">
          <header><h2 id="share-items">What you share</h2></header>
          ${
            state.sharedCategories.length > 0
              ? `<ul class="kept-list">${state.sharedCategories
                  .map((g) => `<li>All of <a href="#focus/${encodeURIComponent(g.category)}"><b>${esc(g.category)}</b></a>, and what you add to it</li>`)
                  .join("")}</ul>`
              : ""
          }
          ${
            shared.length > 0
              ? `<ul class="kept-list">${shared
                  .map(
                    (i) =>
                      `<li><b>${esc(i.name)}</b>${i.lastDoneDay !== undefined ? `<span class="when">${esc(lastDoneText(i, state, o.now))}</span>` : ""} <button class="do" data-action="share-stop" data-item="${esc(i.id)}" aria-label="Stop sharing ${esc(i.name)}">Stop sharing</button></li>`
                  )
                  .join("")}</ul>`
              : `<p>Nothing yet.</p>`
          }
          ${
            o.asking !== undefined
              ? `<div class="share-ask" role="group" aria-label="Share ${esc(o.asking.name)}"><p><b>Share ${esc(o.asking.name)}?</b> Its how-to goes with it:${howtoHtml(o.asking.howto)}</p>
            <p class="pub-actions"><button class="do primary" data-action="share-start" data-item="${esc(o.asking.id)}">Share it</button><button class="do" data-action="share-ask-cancel">Cancel</button></p></div>`
              : others.length > 0
              ? `<form data-form="share-item" class="pub-form">
            <label>Share an item <select name="item">${others.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join("")}</select></label>
            <p class="pub-actions"><button class="do" type="submit">Share it</button></p>
          </form>`
              : ""
          }
        </section>`;
  return `
      <div class="board kept sharing">
        <div class="top">
          <h1><a href="#">cycle-in</a></h1>
          <span class="date">${esc(o.dateStr)} · sharing</span>
          <nav><a href="#">← board</a></nav>
        </div>
        ${o.status}
        ${body}
      </div>`;
}
