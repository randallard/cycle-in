// Story S2 part 2 (ADR-0058, ADR-0059): the Sharing page. Setting up the private repo, syncing, what's
// offered to you, and what you share.
import type { SharedCheckin, SharedOffer } from "../core/shared";
import { NEW_PRIVATE_REPO_URL } from "../core/sharesync";
import { NEW_ORG_URL, membersUrl, peopleUrl, repoUrl, type Site } from "../core/site";
import { repoName } from "../core/sitekey";
import { dayKey } from "../core/time";
import type { ItemState, State } from "../core/types";
import { oftenText, esc, fmtDay, fmtTimeOfDay, howtoHtml } from "./format";
import { SAME_ADDRESS, keyFormHtml } from "./sitekey";

export interface SharingOpts {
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
  /** The key is in but reaches nothing yet: for a member, till the owner approves it. */
  waiting: boolean;
  /** The private repo a link named, until this device has its key. */
  joining?: Site;
  /** They came by someone's link, so there's nobody for them to invite. */
  joined: boolean;
  /** The invitation, with this cycle-in's address in it. */
  message: string;
  canShare: boolean;
  /** Category names to pick from when adding an item. */
  categories: readonly string[];
  /** An item picked to share that has a how-to, which is shown first (S4). */
  asking?: ItemState;
}

/** What sharing gives away, said where it's decided: setting it up, and under About this sharing. */
const WARN = `
          <ul class="plain">
            <li>Anyone who can open the private repo can read what's shared.</li>
            <li>What goes is each shared item, its how-to, and your time and notes on it. Sharing a whole category sends its name too.</li>
            <li>GitHub keeps a copy of what was sent, even if you undo it or stop sharing.</li>
            <li>Nothing else in cycle-in is sent.</li>
          </ul>`;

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

/** Where someone is in setting up: it's a sequence, and each part is on GitHub and back. */
const stage = (at: number, of: number, title: string): string => `<p class="stage">Step ${String(at)} of ${String(of)}</p><h2 id="share-setup">${title}</h2>`;

/** Setting up: making the private repo, or joining the one a link named. */
function setUp(state: State, o: SharingOpts): string {
  const j = o.joining;
  const before =
    j !== undefined
      ? `${stage(1, 2, `Join ${esc(j.owner)}`)}
          <p><b>${esc(j.owner)}</b> would like to share items with you, privately. When either of you does one, it's done for both.</p>
          <p>If you haven't yet, open GitHub's email inviting you to <b>${esc(j.owner)}</b>, and press <b>Join</b>. It helps you make a free account if you need one. Then come back here.</p>`
      : `${stage(1, 3, "Somewhere private to share through")}
          <p>When either of you does a shared item, it's done for both. cycle-in has no server of its own, so what you share goes through a <b>private repo</b>: a folder on GitHub that only the people you choose can open.</p>
          <ol class="pub-steps">
            <li>It goes in a GitHub organization you both belong to, which is free. ${link(NEW_ORG_URL, "Make an organization")}
              <p>Skip this if you have one, from a site you share.</p></li>
            <li>Then the repo itself. ${link(NEW_PRIVATE_REPO_URL, "Make a private repo")}
              <p>Under <b>Owner</b>, choose the organization. Check it says <b>Private</b>. Leave the rest, and create it.</p></li>
            <li>Copy the address of the page you're on then, and paste it here.</li>
          </ol>`;
  return `
        <section class="sheet opened" aria-labelledby="share-setup">
          ${before}
          <form data-form="sharing" class="itemform">
            <label>Private repo's address <input type="url" name="repo" required placeholder="https://github.com/our-farm/shared" value="${j !== undefined ? esc(repoUrl(j)) : ""}" autocomplete="off" /></label>
            <label>Your name, as they'll see it <input type="text" name="name" required maxlength="80" value="${esc(state.postAuthor ?? "")}" autocomplete="off" /></label>
            ${o.setupError !== "" ? `<p class="form-error" role="alert">${esc(o.setupError)}</p>` : ""}
            <p class="form-actions"><button class="do primary" type="submit">Next</button></p>
          </form>
          <h3>What this shares</h3>${WARN}
        </section>`;
}

/** This device's key: the last thing for someone joining, the second for whoever set it up. */
function keyStep(repo: Site, o: SharingOpts): string {
  return `
        <section class="sheet opened" aria-labelledby="share-setup">
          ${o.joining !== undefined ? stage(2, 2, "A key for this device") : stage(2, 3, "A key for this device")}
          <p>It lets cycle-in on this device, and nothing else, read and write <b>${esc(repoName(repo))}</b>.</p>
          <div class="pub-keyform">${keyFormHtml(repo, o.keyForm, "", "shared")}</div>
        </section>`;
}

/** The key is made and waits for its yes, which everyone who joins goes through. */
function waitingHtml(repo: Site, o: SharingOpts): string {
  return `
        <section class="sheet opened waiting" aria-labelledby="waiting-title"><h2 id="waiting-title">Your key needs a yes first</h2>
          <p role="alert">GitHub asks the owner of <b>${esc(repo.owner)}</b> to approve it. Tell them you've made it. Your key is kept here, so there's nothing more to do but wait.</p>
          <p class="pub-actions"><button class="do primary" data-action="share-sync"${o.syncing ? " disabled" : ""}>${o.syncing ? "Checking…" : "Check again"}</button></p>
          <details><summary>They've approved it, or you're the owner?</summary>
            <p>Then check two things on GitHub: that the key was made for <b>${esc(repoName(repo))}</b>, with <b>Contents</b> set to <b>Read and write</b>, and that the organization's <b>Base permissions</b> are <b>Write</b>. You can make another key: forget this one under About this sharing.</p></details>
        </section>`;
}

/** Bringing the other person in: the third step, then folded once someone else has been heard from. */
function inviteHtml(repo: Site, o: SharingOpts, open: boolean): string {
  const steps = `
          <ol class="pub-steps">
            <li>Let members write, once for the organization. ${link(membersUrl(repo.owner), "Open Member privileges")}
              <p>Under <b>Base permissions</b>, choose <b>Write</b> and confirm. It covers every repo in the organization.</p></li>
            <li>Invite them to it. ${link(peopleUrl(repo.owner), "Open People on GitHub")}
              <p>Press <b>Invite member</b> and type their email address. Skip this if they've joined.</p></li>
            <li>Send them a message, with a link that fills this in for them.
              <p class="pub-actions">${o.canShare ? `<button class="do primary" data-action="sharing-send">Share the message</button>` : ""}<button class="do${o.canShare ? "" : " primary"}" data-action="sharing-copy">Copy the message</button></p>
              <details><summary>Read it first</summary><pre class="qs-message">${esc(o.message)}</pre></details></li>
            <li>When they tell you they've made their key, approve it. ${link(`https://github.com/organizations/${encodeURIComponent(repo.owner)}/settings/personal-access-token-requests`, "Open Pending requests")}</li>
          </ol>`;
  return open
    ? `<section class="sheet opened" aria-labelledby="share-setup">${stage(3, 3, "Invite the other person")}${steps}</section>`
    : `<section class="sheet"><details class="fold invite"><summary><h2>Invite someone</h2></summary>${steps}</details></section>`;
}

/** What's offered: a category shared as a whole is one card with one yes; other items have one each. */
function offersHtml(state: State, o: SharingOpts): string {
  const about = (f: SharedOffer): string =>
    `${esc(oftenText(f.cadence))}${f.lastDoneDay !== undefined ? `, last done ${esc(f.lastDoneDay === dayKey(o.now) ? "today" : fmtDay(f.lastDoneDay))}` : ""}`;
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
    return `<form data-form="group-accept" data-group="${esc(id)}" class="itemform offer" aria-label="${esc(name)}">
            <p><b>${esc(last?.by.name ?? "")}</b> shared all of <b>${esc(name)}</b>, ${all.length === 1 ? "1 item" : `${String(all.length)} items`}:</p>
            <ul>${all.map((f) => `<li><b>${esc(f.name)}</b> <span class="sub">${about(f)}</span>${howtoHtml(f.howto)}</li>`).join("")}</ul>
            <label>Your category for them <input type="text" name="category" required value="${esc(name)}" list="share-cats" autocomplete="off" /></label>
            <p class="sub">What they add to it later joins yours by itself. What you add isn't shared back.</p>
            <p class="form-actions"><button class="do primary" type="submit">Add ${all.length === 1 ? "it" : "them all"}</button><button class="do" type="button" data-action="group-no" data-group="${esc(id)}">No thanks</button></p>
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
      `<form data-form="share-have" data-group="${esc(id)}" class="itemform offer" aria-label="${esc(`${name}, already yours`)}">
            <p><b>${esc(last.by.name)}</b> shared all of <b>${esc(name)}</b>. You already have ${String(all.length)} of its items:</p>
            <ul>${all
              .map((f) => {
                const mine = state.items[f.itemId]?.name;
                return `<li><b>${esc(f.name)}</b> <span class="sub">${about(f)}${mine !== f.name ? `; yours is called ${esc(mine ?? "")}` : ""}</span>${howtoHtml(f.howto)}</li>`;
              })
              .join("")}</ul>
            <p>Share them too, and each is done for both of you when either does it. They stay in your category, and take these names and how often.${alone ? " What they add to it later joins yours by itself." : ""}</p>
            <p class="form-actions"><button class="do primary" type="submit">Share them too</button><button class="do" type="button" data-action="group-no" data-have="yes" data-group="${esc(id)}">No thanks</button></p>
          </form>`,
    ];
  });
  const each = single.map((f) => {
    const mine = state.items[f.itemId]?.name;
    return `<form data-form="share-accept" data-item="${esc(f.itemId)}" class="itemform offer" aria-label="${esc(f.name)}">
            <p><b>${esc(f.by.name)}</b> shared <b>${esc(f.name)}</b>: ${about(f)}.${howtoHtml(f.howto)}</p>
            ${
              f.have === true
                ? `<p>You already have it${mine !== f.name ? `, as <b>${esc(mine ?? "")}</b>` : ""}. Share it too, and it's done for both of you when either does it. It takes their name and how often.</p>`
                : `<label>Your category for it <input type="text" name="category" required list="share-cats" autocomplete="off" /></label>`
            }
            <p class="form-actions"><button class="do primary" type="submit">${f.have === true ? "Share it too" : "Add it"}</button><button class="do" type="button" data-action="share-no" data-item="${esc(f.itemId)}">No thanks</button></p>
          </form>`;
  });
  return `<section class="sheet opened offers" aria-labelledby="share-offers"><h2 id="share-offers">Shared with you</h2>
          ${whole.join("")}${both.join("")}${each.join("")}
          <datalist id="share-cats">${o.categories.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist></section>`;
}

/** Who you are here, where it goes, what that gives away, and the ways out. Seldom needed, so it's folded. */
function aboutHtml(state: State, o: SharingOpts): string {
  const s = state.sharing;
  if (s === undefined) return "";
  return `
        <section class="sheet"><details class="fold about"><summary><h2>About this sharing</h2></summary>
          <p>You're <b>${esc(s.me.name)}</b> to the others. It goes through <a href="${esc(repoUrl(s.repo))}" target="_blank" rel="noopener noreferrer">${esc(repoName(s.repo))}</a>, a private repo on GitHub.</p>${WARN}
          <p class="pub-actions">${o.hasKey ? `<button class="do" data-action="sharekey-forget">Forget this device's key</button>` : ""}<button class="do" data-action="sharing-off">Stop using this repo</button></p>
        </details></section>`;
}

/** What you share, and sharing something else. */
function mineHtml(state: State, o: SharingOpts): string {
  const items = Object.values(state.items).filter((i) => !i.archived).sort((a, b) => a.name.localeCompare(b.name));
  const shared = items.filter((i) => i.shared === true);
  const others = items.filter((i) => i.shared !== true);
  const whole = state.sharedCategories.map(
    (g) => `<li><span class="name">All of <a href="#focus/${encodeURIComponent(g.category)}"><b>${esc(g.category)}</b></a><small>and what you add to it</small></span></li>`
  );
  const each = shared.map(
    (i) => `<li><span class="name"><a href="#item/${encodeURIComponent(i.id)}"><b>${esc(i.name)}</b></a>${i.lastDoneDay !== undefined ? `<small>${esc(lastDoneText(i, state, o.now))}</small>` : ""}</span>
              <button class="do" data-action="share-stop" data-item="${esc(i.id)}" aria-label="Stop sharing ${esc(i.name)}">Stop sharing</button></li>`
  );
  const add =
    o.asking !== undefined
      ? `<div class="share-ask" role="group" aria-label="Share ${esc(o.asking.name)}"><p><b>Share ${esc(o.asking.name)}?</b> Its how-to goes with it:${howtoHtml(o.asking.howto)}</p>
            <p class="pub-actions"><button class="do primary" data-action="share-start" data-item="${esc(o.asking.id)}">Share it</button><button class="do" data-action="share-ask-cancel">Cancel</button></p></div>`
      : others.length > 0
        ? `<form data-form="share-item" class="itemform">
            <label>${shared.length > 0 ? "Share something else" : "Pick something to share"} <select name="item" aria-label="Share an item">${others.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join("")}</select></label>
            <p>For all of a category at once, open it from your list.</p>
            <p class="form-actions"><button class="do primary" type="submit">Share it</button></p>
          </form>`
        : "";
  return `
        <section class="sheet opened" aria-labelledby="share-items"><h2 id="share-items">What you share</h2>
          ${whole.length + each.length > 0 ? `<ul class="mine">${whole.join("")}${each.join("")}</ul>` : `<p>Nothing yet. The other person sees only what you pick here, or on an item's own page.</p>`}
          ${add}
        </section>`;
}

/** The page: while it's being set up, the one step you're on; after that, what's new first. */
export function sharingHtml(state: State, o: SharingOpts): string {
  const s = state.sharing;
  // Someone who came by the link is done at their key; whoever set it up has someone to invite.
  const alone = state.sharedCheckins.length === 0 && state.sharedOffers.length === 0;
  const ready = s !== undefined && o.hasKey && !o.same;
  const body =
    s === undefined
      ? setUp(state, o)
      : o.same
        ? `<section class="sheet opened"><h2>Sharing</h2><p>${esc(SAME_ADDRESS)}</p></section>${aboutHtml(state, o)}`
        : !o.hasKey
          ? `${keyStep(s.repo, o)}${aboutHtml(state, o)}`
          : `
        ${o.waiting ? "" : `<div class="synced"><p>${o.syncing ? "Syncing…" : o.synced !== undefined ? `Last synced ${esc(o.synced)}` : "Not synced yet on this visit"}</p><button class="do" data-action="share-sync"${o.syncing ? " disabled" : ""}>Sync now</button></div>`}
        ${o.waiting ? waitingHtml(s.repo, o) : o.trouble !== undefined ? `<section class="sheet opened trouble"><p role="alert">${esc(o.trouble)}</p></section>` : ""}
        ${state.sharedOffers.length > 0 ? offersHtml(state, o) : ""}
        ${state.sharedCheckins.length > 0 ? `<section class="sheet opened" aria-labelledby="share-recent"><h2 id="share-recent">What others did</h2>${othersHtml(state.sharedCheckins, o.now, (id) => state.items[id]?.name ?? "")}</section>` : ""}
        ${alone && o.trouble === undefined && !o.joined ? inviteHtml(s.repo, o, true) : ""}
        ${mineHtml(state, o)}
        ${!(alone && o.trouble === undefined && !o.joined) ? inviteHtml(s.repo, o, false) : ""}
        ${aboutHtml(state, o)}`;
  return `
      <div class="board sharing">
        <div class="top">
          <h1><a href="#">cycle-in</a></h1>
          <nav><a href="#">← board</a></nav>
          <h2 class="day">Sharing</h2>
        </div>
        ${o.status}
        <div class="stack${ready ? "" : " setting-up"}">${body}</div>
      </div>`;
}
