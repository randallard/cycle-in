import { parseBundle, serializeBundle } from "../core/bundle";
import { parseBvConfig } from "../core/bvimport";
import type { CycleEvent } from "../core/events";
import { reduce } from "../core/reduce";
import { isPeriod } from "../core/rollup";
import { GENERAL, ancestors, byTopLevel, categoryName, childrenOf, currentName, matchCategory, researchUrl, withUnder, type CategoryLabel } from "../core/categories";
import { entriesToMove, moveItem } from "../core/move";
import type { SelectionEntry } from "../core/select";
import { selectOptions } from "../core/select";
import { stepProgress } from "../core/steps";
import type { CadenceRefusal, CadenceResult } from "../core/cadence";
import { MAX_LEAD_DAYS, cadenceFrom, isItsDay, isUpcoming } from "../core/cadence";
import type { DueStatus } from "../core/due";
import { MAX_DONE_MINUTES, doneOnDay, minutesLogged, plainDoneMinutes, sinceStartMinutes, undoDone } from "../core/donetime";
import { doneEventIds, itemHistory, type ItemRow } from "../core/itemlog";
import type { Visit } from "../core/visits";
import { deriveVisits, visitedToday } from "../core/visits";
import type { Period } from "../core/rollup";
import { dayKey, fromDayKey, isDayKey, nextAt } from "../core/time";
import type { BvStep, Cadence, ItemState, LogEntryState, PublishedPost, SavedPost, State } from "../core/types";
import { isCadenceKind } from "../core/types";
import { newId } from "../shell/ids";
import type { Guide, QuickStartId, WhatNextSettings } from "../core/whatnext";
import { DEVICE_STEPS, JOIN_STEPS, POST_STEPS, QUICK_STARTS, SHARE_STEPS, SITE_STEPS, effortsToResearch, parseGuide, parseWhatNext, postCandidates, showWhatNext, whatNext } from "../core/whatnext";
import { FIRST_SLOT, MAX_AUTHOR, cleanAuthor, inviteMessage, joinFrom, newSlot, parseOwner, parseSite, pagesUrl, postUrl, repoUrl, sameSite, siteOfPost, type Site, type SiteEntry } from "../core/site";
import { guideHtml, whatNextHtml, type WhatNextPlace } from "./whatnext";
import { keptHtml } from "./kept";
import { categoriesEver, demoEvents, privacyOf } from "../core/demo";
import { demoHiddenHtml, demoOnHtml, privateHtml } from "./demo";
import { setDemo } from "../shell/demo";
import { MAX_HOWTO, cleanHowto } from "../core/howto";
import { handOverHtml, handedHtml } from "./handover";
import { addLabel } from "./proposed";
import { handoverMessage, isHandover, listFrom, listOf } from "../core/handover";
import { change, changing, picked, propose, tick, type Proposed } from "../core/proposed";
import { lastDoneText, othersHtml, sharingHtml, whenDone } from "./sharing";
import { addInputs, outgoing, receive, shareFollowUps, shareInput, takeInputs, type SharedOffer } from "../core/shared";
import { deviceFile, shareFrom, shareMessage, sharedFileText, syncTrouble } from "../core/sharesync";
import { RepoIsPublic, syncShared } from "../shell/sharesync";
import { buildHtml, oneAtATimeHtml, photosKey, postDetailHtml, postsHtml, publishHtml, savedHtml, touched, unfinishedHtml, type PublishPhoto, type PublishUi } from "./publish";
import { parseDraft, serializeDraft } from "../core/postdraft";
import { samePost } from "../core/savedpost";
import type { PostPhotoStore } from "../shell/postphotos";
import { readPhoto } from "../shell/images";
import { IMAGE_SIDE, MAX_IMAGES, checkDraft, fitsInLink, imageFile, itemSlugFor, localIso, newFileUrl, postDir, postMarkdown, uploadUrl } from "../core/post";
import type { EventStore } from "../shell/storage";
import { checkinFields, checkinShows } from "../core/checkin";
import { loopLink, startLink } from "../core/loop";
import { DEFAULT_CONFIG } from "../core/config";
import type { Walk, WalkAction } from "../core/quickstart";
import { MAX_CATEGORY, beginWalk, parseTime, startEffort, walk, written, youtubeId } from "../core/quickstart";
import type { BackgroundHow } from "../core/quickstart";
import { exampleByKey } from "../core/photosearch";
import { PHOTOS_FORMAT, formatOf } from "../core/photobundle";
import type { BackupSettings } from "../core/backup";
import { BACKUP_HOWS, BACKUP_PLANS, askForPlan, backedUp, backupDue, changeCount, changesSince, parsePending, parseSettings } from "../core/backup";
import { sendBackup } from "../shell/backup";
import { canShareFiles, canShareText, copyText, shareFiles, shareText } from "../shell/share";
import { keyFor, parseKey, parseStoredKeys, refusal, repoName, sameAddress, withKey, type SiteKey } from "../core/sitekey";
import { GitHubRefused, checkKey, commitFiles, findBuild, isPrivate } from "../shell/github";
import type { Build } from "../core/postbuild";
import type { PublishWays } from "./publish";
import type { KeyOpts } from "./sitekey";
import { backupChoiceHtml, backupDueHtml } from "./backup";
import { moveState, movedAddress, type MoveFacts } from "../core/moved";
import { eraseCycleIn } from "../shell/erase";
import { movedHtml, movedLineHtml } from "./moved";
import { searchPhotos } from "../shell/openverse";
import { SEARCH_START, quickstartHtml, subjectActions } from "./quickstart";
import { CENTRE, subjectAt } from "../core/backdrop";
import type { BgSearch } from "./quickstart";
import { oftenText, catColor, checkinHtml, esc, fmtClock, fmtDay, fmtMin, sameName, wasHtml, daysText, fmtTimeOfDay, howtoHtml } from "./format";
import { TIME_PERIODS, boardTopHtml, dayBarHtml, doneTimeHtml, minutesText, yourTimeHtml } from "./board";
import { arrangeHtml, categoryTimeHtml, logCategoryHtml, researchHtml, saidUrl } from "./category";
import { addItemHtml, changeOftenHtml, entryPreview, formCategory, partOfHtml } from "./itemform";
import type { HistKind, HistoryModel } from "./history";
import type { Backdrop } from "./backdrop";
import { chartSvg, entriesHtml, historyHtml, historyModel, tooltipHtml } from "./history";
import type { PickerState } from "./picker";
import {
  initPicker,
  moveNode,
  pickNodesHtml,
  pickerHtml,
  pickerSteps,
  selectedCount,
  slugify,
  toggleNode,
} from "./picker";

/** Omit distributed over the event union (plain Omit collapses a union to its
 * common properties, losing every kind-specific payload). */
type EventInput = CycleEvent extends infer E
  ? E extends CycleEvent
    ? Omit<E, "id" | "at" | "v">
    : never
  : never;

/** Transient view state — everything durable lives in the event log. */
interface UiState {
  openItem?: string;
  logItem?: string;
  cadenceItem?: string;
  /** Story O14: the item whose category is being changed. */
  categoryItem?: string;
  /** Story S4: the item whose how-to is being written. */
  howtoItem?: string;
  /** Story S4: an item picked on the Sharing page, whose how-to is shown before it's shared. */
  shareAsk?: string;
  checkinItem?: string;
  /** Story T5: the Done (its event id) whose History row asks "Remove this Done?". */
  removeDoneAsk?: string;
  /** Story T5 (ADR-0047): the Entries gear menu; ADR-0070: Fix entries chosen from it, and the row
   * (`rowKey` in history.ts: an entry id or a Done's event id) whose edit box is open. */
  histMenu?: boolean;
  histFixing?: boolean;
  histEdit?: string;
  /** Story W12: choosing what to post about, from the same gear. */
  histPosting?: boolean;
  /** Story W13: another post was asked for while one is unfinished. */
  publishAsk?: { about: PostAbout; place: string; entryId?: string; row?: string; saved?: string };
  /** The item whose Done button shows a tick for a moment after a Done, by the button itself. */
  doneFlash?: string;
  /** The step whose "practise on a loop" form is open (story C2). */
  loopForm?: { itemId: string; nodeId: string };
  logPanelCat?: string;
  addOpen: boolean;
  status: string;
  statusError: boolean;
  /** Story T3 (ADR-0030): the last Done, for the status line's Undo. Shown only while the status
   * line still says what that Done wrote (`status`), so any later message hides it. */
  undo?: { status: string; label: string } & (
    /** `timeId`: the event its time is in; `since`: the minutes since its Start, to choose again (ADR-0066). */
    | { kind: "done"; ids: string[]; itemId: string; day: string; minutes?: number; timeId?: string; since?: number }
    /** Story T2: a removed entry, put back by a `log-corrected` (ADR-0029), not a retraction. */
    | { kind: "remove"; entryId: string; what: string }
  );
  /** How long the last Done took is being chosen; `other` once a number is asked for (ADR-0066). */
  doneTime?: { other: boolean };
  /** The last Done's line is at the foot of the screen, where the thumb is, for a while. */
  floats?: boolean;
  /** Your time is shown for this long. */
  timePeriod?: Period;
  /** Everything due, not only the first ones. */
  showAll?: boolean;
  /** Story T2: the log entry whose edit box is open. */
  editEntry?: string;
  /** Story T2: History lists every entry in the period, not only the 15 most recent. */
  histAll?: boolean;
  /** Story T4: History's list shows Everything, Time only or Item changes, for the session. */
  histKind: HistKind;
  /** Active branching-video import (ADR-0004); undefined = not importing. */
  picker?: PickerState;
  /** History view controls (the log itself is the durable part). */
  histPeriod: Period;
  histFocus: string;
  /** The QuickStart walkthrough while it's open (stories O1–O3); undefined = closed. */
  quick?: Walk;
  quickError: string;
  /** Story M3: the background step's photo search, and whether a photo is being added. */
  bgSearch: BgSearch;
  bgAdding: boolean;
  /** Story K1: the backup plan is being changed (it opens by itself when one is first needed). */
  backupPlanOpen: boolean;
  /** Story O7: what the walkthrough's backup step did, for its last screen. */
  quickBackup?: string;
  /** Story O8: the What next? card opened from the top bar (it shows even when put away). */
  whatNextOpen: boolean;
  /** A published post's details, and its build as GitHub last said (Ryan, 2026-12-20). */
  postDetail?: { dir: string; build: Build | "looking" | "unknown"; asked: number };
  /** The success line after publishing offers the post's details. */
  statusDetail?: { status: string; dir: string };
  /** Story W11: adding a key, and a publish with it on its way. */
  keyForm?: { error: string; busy: boolean };
  publishing?: boolean;
  /** Story S3: the items a change just shared, with the category they're in. */
  sharedToo?: string[];
  /** Story S3: the category being asked about sharing. */
  shareCat?: string;
  /** The category last added to, offered again for the next item until you go somewhere else. */
  addedTo?: string;
  /** The category whose name, place and kind are being changed. */
  arrangeCat?: string;
  /** ADR-0068: the effort whose research is being looked at, and what was wrong with its address. */
  researchCat?: string;
  researchError?: string;
  /** Story A1: what a link offers, as it's been changed so far, for as long as that link is open. */
  proposed?: { readonly from: string; readonly what: Proposed };
  /** Story S1: the category being handed over. */
  handCat?: string;
  /** Story W15: clearing the old address's copy was asked for, and waits for a yes. */
  movedAsking?: boolean;
  /** Stories O10 and O11: a quick start that's a few screens of steps, while it's open: which one,
   * its steps, and where it is. */
  /** W20 (ADR-0055): `slot` is the site O11 is changing or adding; `choose` asks which first. */
  guide?: Guide & { at: number; error: string; slot?: string; choose?: boolean; mode?: "share" | "join"; org?: string; prefill?: Site; note?: string };
  /** Story W2: publishing an item or one of its check-ins, while it's open. */
  publish?: PublishUi;
}

/** Story K1: this device's backup plan and last backup, and "Not now" before one is chosen.
 * Settings of this browser, not facts for the log. */
/** How long Done shows its tick after a Done. */
const DONE_FLASH_MS = 1500;
/** How long the line after a Done, with Undo and Change time, stays at the foot of the screen. */
const FLOAT_MS = 12_000;
const BACKUP_KEY = "cycle-in.backup";
/** Story O8: quick starts finished on this device, and whether the card was put away. */
/** Story W13 (ADR-0050): the post being written, on this device. */
const POST_DRAFT_KEY = "cycle-in.post-draft";
const WHAT_NEXT_KEY = "cycle-in.what-next";
/** Story W18: the guided quick start in progress, so it survives the page being dropped. */
const GUIDE_KEY = "cycle-in.guide";
/** Story W11 (ADR-0046): this device's key to the site's repo. Never in the log, so never in a backup. */
const SITE_KEY = "cycle-in.site-key";
/** How often a post's details ask GitHub about a build that's still going. */
const BUILD_POLL_MS = 20_000;
const BACKUP_PENDING_KEY = "cycle-in.backup-pending";
/** Story S2 (ADR-0058): this device's name for its own file in the private repo. Not in the log, so a
 * device restored from another's backup has a file of its own. */
const DEVICE_KEY = "cycle-in.device";
/** The private repo a link asked to share through, until it's set up, so going to GitHub can't lose it. */
const JOINING_KEY = "cycle-in.sharing-join";
/** This device joined by someone's link, so it isn't asked to invite anyone. */
const JOINED_KEY = "cycle-in.sharing-joined";
/** How long after a change to a shared item it's sent, so a few in a row go together. */
const SYNC_AFTER_MS = 3_000;

function readKey(key: string): string | undefined {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

function dropKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // As writeKey.
  }
}

function writeKey(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage refused (private mode): it holds until the page closes.
  }
}

/** Set once the QuickStart has been finished or put away, so an empty cycle-in doesn't open on it
 * again. A preference of this browser, not a fact for the log. */
const QUICKSTART_SEEN = "cycle-in.quickstart-seen";

function quickstartSeen(): boolean {
  try {
    return localStorage.getItem(QUICKSTART_SEEN) !== null;
  } catch {
    return true;
  }
}

function markQuickstartSeen(): void {
  try {
    localStorage.setItem(QUICKSTART_SEEN, new Date().toISOString());
  } catch {
    // Storage refused (private mode): the welcome shows again next time, which is harmless.
  }
}

/** Story W3: a post with photos as files, the post first. */
function postFiles(markdown: string, photos: readonly PublishPhoto[]): File[] {
  return [
    new File([markdown], "index.md", { type: "text/markdown" }),
    ...photos.flatMap((ph, i) => (ph.blob !== undefined ? [new File([ph.blob], imageFile(i + 1), { type: "image/jpeg" })] : [])),
  ];
}

/** A file's text as JSON, or undefined if it isn't. */
function asJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** A day key as "Dec 15". */
function shortDay(key: string): string {
  return fromDayKey(key).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** How a dated one-off stands, in words (story B3): "overdue since Dec 10", "due today", "due
 * tomorrow" or "due Dec 15". Empty when it has no due date that counts. */
function dueLabel(d: DueStatus): string {
  switch (d.kind) {
    case "none":
      return "";
    case "overdue":
      return `overdue since ${shortDay(d.due)}`;
    case "soon":
    case "later":
      return d.days === 0 ? "due today" : d.days === 1 ? "due tomorrow" : `due ${shortDay(d.due)}`;
  }
}

/** The forms' refusal for a due date or lead time, in words. */
function cadenceRefusal(reason: CadenceRefusal): string {
  switch (reason) {
    case "due-needs-one-off":
      return "a due date is only for a one-off";
    case "due-not-a-day":
      return "that due date isn't a real day";
    case "lead-needs-due":
      return "days before needs a due date";
    case "lead-not-days":
      return `days before is a whole number from 0 to ${String(MAX_LEAD_DAYS)}`;
  }
}

/** What a post is about: an item, or (ADR-0049) a category. */
type PostAbout = { item: ItemState } | { category: string };

export async function startApp(
  store: EventStore,
  root: HTMLElement,
  backdrop?: Backdrop,
  /** Story W13: where the photos of the post being written are kept. */
  postPhotos?: Promise<PostPhotoStore | undefined>,
  /** Story J2 (ADR-0081): this device is in demo mode. */
  demo = false
): Promise<void> {
  // Demo mode has an unfinished post and quick start of its own: the real ones may be about something
  // private, so they're neither shown nor written over.
  const postDraftKey = demo ? "cycle-in.demo-post-draft" : POST_DRAFT_KEY;
  const guideKey = demo ? "cycle-in.demo-guide" : GUIDE_KEY;
  /** Story W15 (ADR-0053): set only on the copy left at an old address. */
  const movedTo = movedAddress(document.querySelector('meta[name="cycle-in-moved"]')?.getAttribute("content"));
  const events: CycleEvent[] = [...(await store.all())];
  /** All of the log, and what's shown of it: the same, except in demo mode. What's drawn comes from
   * `seen` and `state`; backups, syncing and tidying up read `events` and `full`. */
  let full: State = reduce(events);
  let seen: readonly CycleEvent[] = demo ? demoEvents(events, full) : events;
  let state: State = demo ? reduce(seen) : full;
  function refold(): void {
    full = reduce(events);
    seen = demo ? demoEvents(events, full) : events;
    state = demo ? reduce(seen) : full;
  }
  const ui: UiState = {
    addOpen: false,
    status: "",
    statusError: false,
    histPeriod: "week",
    histFocus: "all",
    histKind: "all",
    quickError: "",
    bgSearch: SEARCH_START,
    bgAdding: false,
    backupPlanOpen: false,
    whatNextOpen: false,
  };
  let backup: BackupSettings | undefined = parseSettings(readKey(BACKUP_KEY));
  let backupPending = parsePending(readKey(BACKUP_PENDING_KEY));
  let whatNextSettings: WhatNextSettings = parseWhatNext(readKey(WHAT_NEXT_KEY));
  let siteKeys: SiteKey[] = parseStoredKeys(readKey(SITE_KEY));
  /** Story O15: where the "where it's kept" page was opened from in this visit, and how far down. */
  let keptFrom: { url: string; scroll: number } | undefined;
  /** Story S2: how syncing shared items is going, on this visit. */
  const sync: { busy: boolean; again: boolean; timer?: number; at?: Date; trouble?: string; waiting?: boolean; sent?: string | undefined; keyForm: { error: string; busy: boolean }; setupError: string } = {
    busy: false,
    again: false,
    keyForm: { error: "", busy: false },
    setupError: "",
  };
  const syncSeen = new Set<string>();
  const saveWhatNext = (next: WhatNextSettings): void => {
    whatNextSettings = next;
    writeKey(WHAT_NEXT_KEY, JSON.stringify(next));
  };
  /** Story M3: the walkthrough opens on choosing a background, unless this device has a photo. */
  const firstStep = (): Walk => beginWalk(backdrop === undefined || backdrop.has());
  // Story O1: an empty cycle-in opens on the welcome, until it has been answered once.
  if (movedTo === undefined && Object.keys(state.items).length === 0 && state.logEntries.length === 0 && !quickstartSeen()) {
    ui.quick = firstStep();
  }
  let histModel: HistoryModel | undefined;

  let lastAt: string | undefined;
  const mkEvent = (e: EventInput): CycleEvent => {
    lastAt = nextAt(new Date(), lastAt);
    return { ...e, id: newId(), at: lastAt, v: 1 };
  };

  async function dispatch(...inputs: EventInput[]): Promise<CycleEvent[]> {
    const written: CycleEvent[] = [];
    delete ui.sharedToo;
    for (const input of inputs) {
      const e = mkEvent(input);
      await store.append(e);
      events.push(e);
      written.push(e);
    }
    refold();
    await followShares();
    render();
    syncIfChanged();
    return written;
  }

  /** Story S3 (ADR-0060): whatever just put an item in a shared category, share it; and add what joined a
   * category of theirs. Here, so no way of adding, moving or renaming can miss it. */
  async function followShares(): Promise<void> {
    const next = shareFollowUps(full);
    if (next.length === 0) return;
    for (const input of next) {
      const e = mkEvent(input);
      await store.append(e);
      events.push(e);
    }
    refold();
    const names = next.flatMap((x) => (x.kind === "item-shared" && x.group !== undefined ? [x.name] : []));
    if (names.length > 0 && !demo) ui.sharedToo = names;
  }

  /** Story S2: this device's key to the private repo, if it has one and may keep one. In demo mode
   * `state.sharing` is left out, so nothing syncs until it's off. */
  function shareKey(): string | undefined {
    const repo = state.sharing?.repo;
    return repo !== undefined && movedTo === undefined && !sameAddress(location.href, repo) ? keyFor(siteKeys, repo) : undefined;
  }

  /** This device's file as it should be now; undefined when nothing was ever shared from it. */
  function sharedFile(): string | undefined {
    const me = state.sharing?.me;
    const out = me !== undefined ? outgoing(events, me) : [];
    return out.length > 0 ? sharedFileText(out) : undefined;
  }

  /** After something changed: a sync shortly, if it changed what the other person should hear. */
  function syncIfChanged(): void {
    if (shareKey() === undefined || sharedFile() === sync.sent) return;
    window.clearTimeout(sync.timer);
    sync.timer = window.setTimeout(() => void syncNow(), SYNC_AFTER_MS);
  }

  /** Redraw after a sync, unless that would take what's being typed. The next redraw shows it. */
  function renderQuietly(): void {
    const at = document.activeElement;
    const fields = [...root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")];
    if (at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement || at instanceof HTMLSelectElement) return;
    if (fields.some((f) => ((f.type === "checkbox" || f.type === "radio") && f instanceof HTMLInputElement ? f.checked !== f.defaultChecked : f.type !== "file" && f.value !== f.defaultValue))) return;
    render();
  }

  /** Story S2 (ADR-0058): one sync at a time; asked for during one, another follows. */
  async function syncNow(): Promise<void> {
    const sharing = state.sharing;
    const key = shareKey();
    if (sharing === undefined || key === undefined) return;
    if (sync.busy) {
      sync.again = true;
      return;
    }
    window.clearTimeout(sync.timer);
    sync.busy = true;
    if (location.hash === "#sharing") renderQuietly();
    let device = readKey(DEVICE_KEY);
    if (device === undefined) {
      device = newId();
      writeKey(DEVICE_KEY, device);
    }
    const before = events.length;
    const heard = new Set(state.sharedCheckins.map((c) => c.id));
    try {
      let text: string | undefined;
      await syncShared(
        sharing.repo,
        key,
        deviceFile(device),
        syncSeen,
        async (facts) => {
          for (const e of receive(events, facts)) {
            await store.append(e);
            events.push(e);
          }
          refold();
          await followShares();
        },
        () => (text = sharedFile())
      );
      sync.sent = text;
      sync.at = new Date();
      delete sync.trouble;
      delete sync.waiting;
    } catch (e: unknown) {
      sync.waiting = e instanceof GitHubRefused && (e.status === 403 || e.status === 404);
      sync.trouble = syncTrouble(e instanceof RepoIsPublic ? "public" : e instanceof GitHubRefused ? e.status : 0, sharing.repo);
    }
    sync.busy = false;
    // On the board a done item just leaves the list, so say who did it.
    const did = state.sharedCheckins.filter((c) => c.done && !heard.has(c.id));
    const last = did.at(-1);
    const undoShowing = ui.undo !== undefined && ui.undo.status === ui.status;
    if (last !== undefined && !ui.statusError && !undoShowing) {
      ui.status = `${last.by.name} did ${state.items[last.itemId]?.name ?? "a shared item"}, ${whenDone(last, new Date())}.${did.length > 1 ? ` And ${String(did.length - 1)} more.` : ""}`;
      ui.statusError = false;
    }
    if (events.length > before || location.hash === "#sharing") renderQuietly();
    if (sync.again) {
      sync.again = false;
      void syncNow();
    }
  }

  /** Opening an item's page is a visit (story C3, ADR-0022): record a start,
   * tagged as opened, the first time it's opened on a given day. `opening`
   * stops a second render from recording again before the first write lands. */
  const opening = new Set<string>();
  function recordOpened(itemId: string, now: Date): void {
    const item = state.items[itemId];
    if (item === undefined || item.archived || opening.has(itemId)) return;
    if (visitedToday(deriveVisits(seen).get(itemId), now)) return;
    opening.add(itemId);
    void dispatch({ kind: "item-started", itemId, via: "opened" }).finally(() => opening.delete(itemId));
  }

  /** The status line, with T3's Undo beside a Done's message while it's still the one showing. */
  function statusHtml(): string {
    const u = ui.undo;
    const undo =
      u !== undefined && u.status === ui.status && !ui.statusError
        ? ` <button class="undo" data-action="undo" aria-label="${esc(u.label)}">Undo</button>`
        : "";
    const d = ui.statusDetail;
    const more = d !== undefined && d.status === ui.status && !ui.statusError ? ` <button class="undo" data-action="post-detail" data-dir="${esc(d.dir)}">Details</button>` : "";
const done = u?.kind === "done" && u.status === ui.status && !ui.statusError ? u : undefined;
    const change =
      done !== undefined ? ` <button class="undo" data-action="done-time" aria-expanded="${String(ui.doneTime !== undefined)}" aria-label="Change time for ${esc(state.items[done.itemId]?.name ?? "it")}">Change time</button>` : "";
        return `${movedBlock()}<div class="said${done !== undefined && ui.floats === true ? " floats" : ""}"><p class="status${ui.statusError ? " error" : ""}" role="status">${esc(ui.status)}${change}${undo}${more}</p>${done !== undefined && ui.doneTime !== undefined ? doneTimeHtml(state.items[done.itemId]?.name ?? "it", done.since, ui.doneTime.other) : ""}</div>${ui.sharedToo !== undefined ? `<p class="shared-too">Shared with its category: ${esc(ui.sharedToo.join(", "))}.</p>` : ""}${postDetailBlock()}${publishTop()}`;
  }

  /** A published post's details, under the status line on any page. */
  function postDetailBlock(): string {
    const d = ui.postDetail;
    const p = d !== undefined ? state.posts.find((x) => x.dir === d.dir) : undefined;
    const site = p !== undefined ? siteOfPost(p, state.sites)?.site : undefined;
    return d !== undefined && site !== undefined && p !== undefined ? postDetailHtml(p, site, d.build) : "";
  }

  /** Asks GitHub for the post's build, and again while it's building and its details are open. A
   * new commit may have no run for a few seconds, so not finding one is tried again, for a while. */
  function followBuild(dir: string): void {
    const p = state.posts.find((x) => x.dir === dir);
    const site = p !== undefined ? siteOfPost(p, state.sites)?.site : undefined;
    if (p?.commit === undefined || site === undefined) return;
    void findBuild(site, p.commit).then((b) => {
      const d = ui.postDetail;
      if (d?.dir !== dir) return; // closed, or another opened
      const asked = d.asked + 1;
      ui.postDetail = { dir, asked, build: b ?? (asked < 6 ? "looking" : "unknown") };
      // Only the build's line changes, so the focus and anything typed elsewhere stay put.
      const el = root.querySelector(".post-detail .pd-build");
      if (el !== null) el.innerHTML = buildHtml(site, ui.postDetail.build);
      if (b === undefined ? asked < 6 : b.state === "building") setTimeout(() => {
        followBuild(dir);
      }, BUILD_POLL_MS);
    });
  }

  /** Story W15: at an old address, the steps on the board and a line to them elsewhere. */
  function movedBlock(): string {
    if (movedTo === undefined) return "";
    if (location.hash !== "") return movedLineHtml(movedTo);
    const facts = moveFacts();
    const move = moveState(facts);
    return movedHtml({ address: movedTo, facts, move, asking: ui.movedAsking === true && move.canClear });
  }

  function moveFacts(): MoveFacts {
    const changes = changeCount(events);
    return { changes, notBackedUp: changesSince(changes, backup), photos: backdrop?.photosBackup() ?? "none", unfinishedPost: ui.publish !== undefined };
  }

  async function clearMoved(): Promise<void> {
    if (!moveState(moveFacts()).canClear) return;
    try {
      await eraseCycleIn();
    } catch (err) {
      delete ui.movedAsking;
      say(`Couldn't clear all of this copy: ${err instanceof Error ? err.message : String(err)}`, true);
      return;
    }
    location.reload();
  }

  function say(status: string, isError = false): void {
    ui.status = status;
    ui.statusError = isError;
    render();
  }

  /** Update the status line *without* re-rendering — for validation messages
   * on an open form, where a re-render would wipe the values typed into it
   * (the forms are DOM-held by design). Falls back to a render if the status
   * node isn't on the page. */
  function sayInPlace(status: string): void {
    ui.status = status;
    ui.statusError = true;
    const el = root.querySelector<HTMLElement>("p.status");
    if (el === null) {
      render();
      return;
    }
    el.textContent = status;
    el.classList.add("error");
  }

  // ── view helpers ─────────────────────────────────────────────────────────

  function categoriesOf(s: State): string[] {
    const cats = new Set<string>();
    for (const it of Object.values(s.items)) {
      if (!it.archived) cats.add(it.category);
    }
    for (const l of s.logEntries) cats.add(l.category);
    // Story B2: an effort can exist with nothing logged or added under it yet.
    for (const [n, i] of Object.entries(s.categories.byName)) {
      cats.add(n);
      if (i.parent !== undefined) cats.add(i.parent);
    }
    return [...cats].sort();
  }

  /** Story B2 (ADR-0025): a category's label, parent and name, on its focus page. */
  function arrangeForm(cat: string, cats: readonly string[]): string {
    const info = state.categories.byName[cat] ?? {};
    const below = new Set(cats.filter((c) => ancestors(state.categories, c).includes(cat)));
    return arrangeHtml(cat, info, cats.filter((c) => c !== cat && !below.has(c)));
  }

  function focusCategory(): string | undefined {
    const m = /^#focus\/(.+)$/.exec(location.hash);
    const name = m ? decodeURIComponent(m[1] ?? "") : undefined;
    // Story J2: an address from before demo mode, or typed in it, mustn't show a private name.
    if (demo && name !== undefined && privacyOf(events, full).hidesCategory(name)) {
      history.replaceState(null, "", location.pathname);
      return undefined;
    }
    return name;
  }

  function itemRoute(): string | undefined {
    const m = /^#item\/(.+)$/.exec(location.hash);
    return m ? decodeURIComponent(m[1] ?? "") : undefined;
  }

  function chipFor(entry: SelectionEntry): string {
    if (entry.due.kind === "overdue") return `<span class="chip overdue">${esc(dueLabel(entry.due))}</span>`;
    if (entry.due.kind === "soon") return `<span class="chip due">${esc(dueLabel(entry.due))}</span>`;
    if (entry.orange) return `<span class="chip overdue">time went by</span>`;
    switch (entry.reason) {
      case "held":
        return `<span class="chip pinned">pinned</span>`;
      case "bumped":
        return `<span class="chip bumped">bumped</span>`;
      case "early":
        return `<span class="chip early">early</span>`;
      case "overdue":
      case "due-soon":
      case "due-timed":
      case "due":
        return "";
    }
  }

  /** Compact at-a-glance "step k/n" chip for a BV item (current step title as
   * hover text); empty for non-BV items. */
  function stepChip(item: ItemState): string {
    const p = stepProgress(item);
    if (p === undefined) return "";
    const label =
      p.current !== undefined
        ? `step ${String(p.index + 1)}/${String(p.total)}`
        : `${String(p.total)} steps`;
    const looped = item.loop !== undefined ? p.steps.find((s) => s.nodeId === item.loop?.nodeId) : undefined;
    const loopChip =
      looped !== undefined
        ? ` <span class="chip step" title="Start opens ${esc(looped.title)} on a loop">⟲ ${esc(looped.title)}</span>`
        : "";
    return `<span class="chip step" title="${esc(p.current?.title ?? "")}">${label}</span>${loopChip}`;
  }

  /** The step context + advance control shown inside a BV item's expanded
   * verbs: where you are now, and the button that moves to the next step. */
  function stepControl(item: ItemState): string {
    const p = stepProgress(item);
    if (p === undefined) return "";
    const now =
      p.current !== undefined
        ? `<span class="stepnow">now: <b>${esc(p.current.title)}</b> · step ${String(p.index + 1)}/${String(p.total)}</span>`
        : `<span class="stepnow">${String(p.total)} steps · not started</span>`;
    const advance =
      p.next !== undefined
        ? `<button class="do" data-action="advance" data-item="${esc(item.id)}">Advance to ${esc(p.next.title)} →</button>`
        : `<span class="chip">final step</span>`;
    return `<span class="stepctl">${now}${advance}</span>`;
  }

  /** Story S2: Share, on an item's page and in its ⋯ menu; before it's set up, the way there. */
  function shareVerb(item: ItemState): string {
    if (state.sharing === undefined) return `<a class="do" href="#sharing">Share…</a>`;
    return item.shared === true
      ? `<button class="do" data-action="share-stop" data-item="${esc(item.id)}">Stop sharing</button>`
      : `<button class="do" data-action="share-start" data-item="${esc(item.id)}">Share</button>`;
  }

  function verbsFor(item: ItemState): string {
    if (ui.logItem === item.id) {
      return `
        <form class="inline-form" data-form="log" data-item="${esc(item.id)}">
          <label>minutes <input type="number" name="minutes" min="1" max="1440" required /></label>
          <label>note <input type="text" name="notes" maxlength="200" /></label>
          <label>tags <input type="text" name="tags" maxlength="120" placeholder="comma, separated" /></label>
          <button class="do" type="submit">Save log</button>
          <button class="do" type="button" data-action="close-forms">Cancel</button>
          ${sharedHint(item)}
        </form>`;
    }
    if (ui.cadenceItem === item.id) return changeOftenHtml(item.id, item.cadence);
    if (ui.openItem !== item.id) return "";
    const holdVerb = item.held
      ? `<button class="do" data-action="release" data-item="${esc(item.id)}">Release hold</button>`
      : `<button class="do" data-action="hold" data-item="${esc(item.id)}">Hold on list</button>`;
    return `
      ${item.howto !== undefined ? `<p class="howto-row">${howtoHtml(item.howto)}</p>` : ""}
      <span class="allverbs">
        ${stepControl(item)}
        <button class="do" data-action="start" data-item="${esc(item.id)}">Start</button>
        <button class="do" data-action="open-log" data-item="${esc(item.id)}">Log time…</button>
        ${shareVerb(item)}
        ${holdVerb}
        <button class="do" data-action="dismiss" data-item="${esc(item.id)}">Not today</button>
        <button class="do" data-action="bump" data-item="${esc(item.id)}">Bump for tomorrow</button>
        <button class="do" data-action="open-cadence" data-item="${esc(item.id)}">Change how often…</button>
        <button class="do" data-action="archive" data-item="${esc(item.id)}">Archive</button>
      </span>`;
  }

  /** Done, which logs the usual time; the line after it says how long, and can change it (ADR-0066). */
  function doneControl(item: ItemState): string {
    return `<button class="do done" data-action="done" data-item="${esc(item.id)}">${ui.doneFlash === item.id ? "Done ✓" : "Done"}</button>`;
  }

  /** What else there is to know about an item, after how often. */
  const marks = (it: ItemState): string => `${it.shared === true ? " · shared" : ""}${it.howto !== undefined ? " · how-to in ⋯" : ""}`;

  /** A row: what it is, then Done. `first`: among what comes first, which says why instead of a chip. */
  function itemRow(entry: SelectionEntry, sub: string, first = false): string {
    const it = entry.item;
    return `
      <li class="item${first && entry.orange ? " late" : ""}">
        <span class="name"><a class="itemlink" href="#item/${encodeURIComponent(it.id)}"><b>${esc(it.name)}</b></a><small>${esc(sub)}${marks(it)}</small></span>
        ${stepChip(it)}
        ${first ? "" : chipFor(entry)}
        ${doneControl(it)}
        <button class="more" data-action="toggle-verbs" data-item="${esc(it.id)}"
          aria-label="More actions for ${esc(it.name)}" aria-expanded="${String(ui.openItem === it.id)}">⋯</button>
        ${verbsFor(it)}
      </li>`;
  }

  /** Why an item comes first, and which one it is: two can both be called "Morning" (UAT finding 30). */
  function firstText(e: SelectionEntry): string {
    const it = e.item;
    const of = it.subCategory ?? (sameName(it.name, it.category) || focusCategory() === it.category ? undefined : it.category);
    const t = it.cadence.atTime;
    const says =
      e.due.kind === "overdue" || e.due.kind === "soon"
        ? dueLabel(e.due)
        : e.orange && t !== undefined
          ? `was for ${fmtTimeOfDay(new Date(2026, 0, 1, t.hour, t.minute).toISOString())}`
          : e.reason === "held"
            ? "held here until you release it"
            : oftenText(it.cadence);
    return of !== undefined ? `${of}, ${says}` : says.charAt(0).toUpperCase() + says.slice(1);
  }

  const lateFirst = (all: readonly SelectionEntry[]): SelectionEntry[] => [...all.filter((e) => e.orange), ...all.filter((e) => !e.orange)];

  /** What's for later today, folded into one line; opened, each can be done early. */
  function laterHtml(items: readonly ItemState[], now: Date): string {
    const later = items.filter((i) => isUpcoming(i, now) && !state.dismissals.some((d) => d.itemId === i.id && d.date === dayKey(now))).sort((a, b) => minuteOf(a) - minuteOf(b));
    if (later.length === 0) return "";
    const at = (i: ItemState): string => `${i.name}, ${oftenText(i.cadence).split(" at ").at(-1) ?? ""}`;
    return `
        <details class="later"><summary>Later: ${esc(later.map(at).join("; "))}</summary>
          <ul class="items">${later.map((i) => itemRow({ item: i, reason: "due", orange: false, due: { kind: "none" } }, oftenText(i.cadence))).join("")}</ul></details>`;
  }
  const minuteOf = (i: ItemState): number => (i.cadence.atTime?.hour ?? 0) * 60 + (i.cadence.atTime?.minute ?? 0);

  /** Today: what comes first, then the rest by category, then what's for later (ADR-0066). */
  function dayHtml(shown: readonly SelectionEntry[], more: number, cats: readonly string[], now: Date): string {
    // What's late, then the rest in the order they came.
    const first = lateFirst(shown.filter(isFirst));
    const rest = shown.filter((e) => !isFirst(e));
    const groups = byTopLevel(state.categories, cats).flatMap((g) => {
      const within = new Set([g.top, ...g.under.map((u) => u.category)]);
      const mine = rest.filter((e) => within.has(e.item.category));
      if (mine.length === 0) return [];
      const rows = mine.map((e) => {
        const where = [e.item.category !== g.top ? e.item.category : undefined, e.item.subCategory].filter((x) => x !== undefined);
        return itemRow(e, [oftenText(e.item.cadence), ...where].join(", "));
      });
      return [`
          <section class="group" aria-label="${esc(g.top)}">
            <h3><span class="dot" style="background:${catColor(g.top, cats)}"></span><a href="#focus/${encodeURIComponent(g.top)}">${esc(g.top)}</a>${sharedCategory(g.top) !== undefined ? `<span class="chip kind">shared</span>` : ""}</h3>
            <ul class="items">${rows.join("")}</ul>
          </section>`];
    });
    const later = laterHtml(Object.values(state.items), now);
    return `
        ${first.length > 0 ? `<section class="sheet first-up" aria-label="First"><ul class="items">${first.map((e) => itemRow(e, firstText(e), true)).join("")}</ul></section>` : ""}
        <section class="sheet today" aria-label="Today">
          ${groups.join("")}
          ${shown.length === 0 ? `<p class="caught-up">You're caught up.</p>` : ""}
          ${more > 0 ? `<p class="more-due"><button class="linklike" data-action="show-all">${more === 1 ? "1 more is due" : `${String(more)} more are due`}</button></p>` : ""}
          ${later}
        </section>`;
  }

  /** Held items, dated one-offs that are overdue or due soon (story B3, ADR-0027), and timed items whose
   * time has passed. */
  function isFirst(e: SelectionEntry): boolean {
    return e.reason === "held" || e.reason === "overdue" || e.reason === "due-soon" || e.reason === "due-timed";
  }

  /** A category's page: what's due in it first, as on the board; what's changed once in a while is asked for. */
  function panelFor(cat: string, entries: SelectionEntry[], cats: readonly string[], now: Date): string {
    const info = state.categories.byName[cat];
    const color = catColor(cat, cats);
    const rows = [...lateFirst(entries.filter(isFirst)), ...entries.filter((e) => !isFirst(e))]
      .map((e) => (isFirst(e) ? itemRow(e, firstText(e), true) : itemRow(e, [oftenText(e.item.cadence), e.item.category !== cat ? e.item.category : undefined, e.item.subCategory].filter((x) => x !== undefined).join(", "))))
      .join("");
    // Story T6: today's done items stay, linked, so their time is a tap away. Story B6 (ADR-0062): and what's
    // off the board till its day, so this is where to find it.
    const quiet = (title: string, kind: string, all: readonly { id: string; name: string; says: string }[]): string =>
      all.length === 0
        ? ""
        : `
          <div class="quiet ${kind}"><h3>${title}</h3>
            <ul>${all.map((x) => `<li><a href="#item/${encodeURIComponent(x.id)}"><span class="name">${esc(x.name)}</span><span class="says">${esc(x.says)}</span></a></li>`).join("")}</ul></div>`;
    // As on the board, what's in a category under this one is here too.
    const within = [...withUnder(state.categories, cat)];
    const all = within.flatMap(itemsIn);
    const done = within.flatMap((c) => doneOnDay(state, c, dayKey(now))).map((d) => {
      const by = state.items[d.itemId]?.lastDoneBy?.name;
      return { id: d.itemId, name: d.name, says: d.minutes > 0 ? minutesText(d.minutes) : by !== undefined ? `by ${by}` : "no time" };
    });
    const other = all.filter((i) => !i.held && !isItsDay(i, now)).map((i) => ({ id: i.id, name: i.name, says: daysText(i.cadence) }));
    return `
      <section class="category" style="--c:${color}" aria-labelledby="category-name">
        <header>
          <h2 id="category-name"><span class="dot" style="background:${color}"></span>${esc(cat)}</h2>
          ${info?.label !== undefined ? `<span class="chip kind">${info.label}</span>` : ""}${sharedCategory(cat) !== undefined ? `<span class="chip kind">shared</span>` : ""}
          ${info?.parent !== undefined ? `<p class="under">part of <a href="#focus/${encodeURIComponent(info.parent)}">${esc(info.parent)}</a></p>` : ""}
          ${info?.research !== undefined ? `<p class="under">research at <a href="${esc(info.research)}" target="_blank" rel="noopener noreferrer">${esc(saidUrl(info.research))}</a></p>` : ""}
        </header>
        ${categoryTimeHtml(state, cat, cats, now)}
        <div class="sheet">
          ${rows !== "" ? `<ul class="items">${rows}</ul>` : `<p class="caught-up">${all.length > 0 ? "You're caught up here." : `Nothing in ${esc(cat)} yet.`}</p>`}
          ${laterHtml(all, now)}
          ${quiet("Done today", "donetoday", done)}
          ${quiet("On other days", "otherdays", other)}
        </div>
        ${
          ui.logPanelCat === cat
            ? `<div class="sheet opened">${logCategoryHtml(cat)}</div>`
            : `<p class="acts"><button class="do" data-action="open-add">Add to ${esc(cat)}</button><button class="do" data-action="open-panel-log" data-cat="${esc(cat)}">Log time…</button></p>`
        }
        ${categoryMore(cat, cats)}
      </section>`;
  }

  /** What's done to a category once in a while: sharing it, handing it over, and what it's called. */
  function categoryMore(cat: string, cats: readonly string[]): string {
    const open = ui.arrangeCat === cat ? arrangeForm(cat, cats) : ui.shareCat === cat ? shareAskHtml(cat) : ui.handCat === cat ? handOver(cat) : ui.researchCat === cat ? researchHtml(cat, state.categories.byName[cat] ?? {}, effortsToResearch(state).filter((c) => c !== cat), ui.researchError ?? "") : "";
    if (open !== "") return `<div class="sheet opened">${open}</div>`;
    const c = esc(cat);
    const share =
      state.sharing === undefined
        ? `<a class="do" href="#sharing">Share this category…</a>`
        : sharedCategory(cat) !== undefined
          ? `<button class="do" data-action="category-unshare" data-cat="${c}">Stop sharing this category</button>`
          : `<button class="do" data-action="category-share-ask" data-cat="${c}">Share this category…</button>`;
    const hand = listOf(cat, Object.values(state.items)).items.length > 0 ? `<button class="do" data-action="hand-open" data-cat="${c}">Hand over this list…</button>` : "";
    const info = state.categories.byName[cat];
    const research = info?.label === "effort" || info?.research !== undefined ? `<button class="do" data-action="research-open" data-cat="${c}">${info.research !== undefined ? "Its research…" : "Research it…"}</button>` : "";
    return `<p class="acts seldom">${research}<button class="do" data-action="arrange-open" data-cat="${c}">Name and place…</button>${share}${hand}</p>`;
  }

  const sharedCategory = (cat: string) => state.sharedCategories.find((g) => g.category === cat);
  const itemsIn = (cat: string): ItemState[] => Object.values(state.items).filter((i) => i.category === cat && !i.archived);

  const appBase = (): string => new URL(import.meta.env.BASE_URL, location.href).href;

  /** Story S1 (ADR-0061): giving someone a copy of this category's items. */
  function handOver(cat: string): string {
    const list = listOf(cat, Object.values(state.items));
    return list.items.length > 0 ? handOverHtml(list, handoverMessage(appBase(), list), canShareText()) : "";
  }

  /** Story S3 (ADR-0060): sharing a whole category, on its page, saying first what would go. */
  function shareAskHtml(cat: string): string {
    const names = itemsIn(cat).map((i) => i.name);
    const hows = itemsIn(cat).filter((i) => i.howto !== undefined && i.shared !== true);
    const under = childrenOf(state.categories, cat);
    return `
        <div class="share-ask" role="group" aria-label="Share ${esc(cat)}">
          <p><b>Share all of ${esc(cat)}?</b> ${names.length > 0 ? `Now: ${esc(names.join(", "))}.` : "It has no items yet."}</p>
          ${hows.length > 0 ? `<p>Their how-tos go too:</p><ul>${hows.map((i) => `<li><b>${esc(i.name)}</b>${howtoHtml(i.howto)}</li>`).join("")}</ul>` : ""}
          <p>Anything you add or move into it later is shared too.</p>
          <p>They'll see its name, and your time and notes on its items from now on.${under.length > 0 ? ` ${esc(under.join(", "))} ${under.length === 1 ? "isn't" : "aren't"} included.` : ""}</p>
          <p class="pub-actions"><button class="do primary" data-action="category-share" data-cat="${esc(cat)}">Share it</button><button class="do" data-action="category-share-cancel">Cancel</button></p>
        </div>`;
  }

  /** Story T8: the focus page's own history: this category and everything under it. */
  function focusHistory(cat: string, cats: readonly string[], now: Date): string {
    const within = withUnder(state.categories, cat);
    const posts = state.posts.filter((p) => p.itemId === undefined && p.category !== undefined && within.has(currentName(state.categories, p.category)));
    const model = histWith(historyModel(state, cats, "year", "all", now, 1, deriveVisits(seen), ui.histAll === true, ui.histKind, itemHistory(seen, state), within));
    model.of = cat;
    const saved = state.savedPosts.filter((p) => p.itemId === undefined && p.category !== undefined && within.has(currentName(state.categories, p.category)));
    return `${fromSaved() ? publishPanel() : ""}${savedHtml(saved)}${entriesHtml(model)}${postsHtml(posts, postSite, state.sites.length > 1)}`;
  }

  /** The gear's choices, on whichever list is showing. */
  function histWith(model: HistoryModel): HistoryModel {
    if (ui.histMenu === true) model.menuOpen = true;
    if (ui.histFixing === true) {
      model.fixing = true;
      const form = ui.histEdit !== undefined ? histEditForm(ui.histEdit) : "";
      if (ui.histEdit !== undefined && form !== "") model.editing = { row: ui.histEdit, form };
    }
    if (ui.histPosting === true) model.posting = true;
    const form = fromSaved() ? "" : publishPanel();
    if (form !== "") model.writing = { row: (ui.publishAsk ?? ui.publish)?.row ?? "", form };
    return model;
  }

  function addForm(cats: readonly string[]): string {
    return ui.addOpen ? addItemHtml(cats, focusCategory() ?? ui.addedTo ?? "") : "";
  }

  /** The entry a form describes, as it's filled in; or how often, on the form for that alone. */
  /** Story A1: what the open link offers, with the changes made to it. */
  function offered(): Proposed | undefined {
    if (ui.proposed?.from !== location.hash) {
      const list = listFrom(location.hash);
      if (list === undefined) return undefined;
      ui.proposed = { from: location.hash, what: propose(list) };
    }
    return ui.proposed.what;
  }

  /** Redraws it changed, with the category typed so far, and `focus` where they were. */
  function offer(what: Proposed, focus: string): void {
    const typed = root.querySelector<HTMLInputElement>('form[data-form="handed"] [name="category"]')?.value;
    ui.proposed = { from: location.hash, what: { ...what, ...(typed !== undefined ? { into: typed } : {}) } };
    render();
    root.querySelector<HTMLElement>(focus)?.focus();
  }

  function previewEntry(form: HTMLFormElement): void {
    const d = new FormData(form);
    const text = (name: string): string => {
      const v = d.get(name);
      return typeof v === "string" ? v.trim() : "";
    };
    // The QuickStart asks a question at a time: what isn't on this form was said before, or is still open.
    if (form.dataset["form"] === "qs" && ui.quick !== undefined && ui.quick.step !== "often") {
      const a = ui.quick.answers;
      const cats = categoriesOf(state);
      const preview = form.querySelector(".preview");
      if (preview === null) return;
      preview.innerHTML =
        ui.quick.step === "part-of"
          ? entryPreview(a.name ?? "", matchCategory(formCategory(form), cats) || GENERAL, a.cadence, cats)
          : entryPreview(text("name"), a.effort, undefined, cats);
      return;
    }
    const kind = text("kind");
    if (!isCadenceKind(kind)) return;
    const days = d.getAll("day").map(Number);
    const made = oftenFrom(kind, text, days);
    // Two days are "either" and "both"; more are "any one" and "every one".
    const [any, every] = days.length === 2 ? ["Either day", "Both days"] : ["Any one of them", "Every one of them"];
    for (const [v, says] of [["any", any], ["every", every]] as const) {
      const el = form.querySelector(`[name="which"][value="${v}"] + span`);
      if (el !== null) el.textContent = says;
    }
    form.classList.toggle("many-days", days.length > 1);
    form.classList.toggle("has-due", text("due") !== "");
    if (!made.ok) return;
    const now = form.querySelector(".often-now");
    if (now !== null) now.textContent = oftenText(made.cadence);
    const preview = form.querySelector(".preview");
    const cats = categoriesOf(state);
    if (preview === null) return;
    const quick = form.dataset["form"] === "qs" ? ui.quick?.answers : undefined;
    preview.innerHTML = quick !== undefined ? entryPreview(quick.name ?? "", quick.effort, made.cadence, cats) : entryPreview(text("name"), matchCategory(formCategory(form), cats) || GENERAL, made.cadence, cats);
  }

  /** How often, from a form: only what's showing for that kind counts. */
  function oftenFrom(kind: Cadence["kind"], str: (name: string) => string, days: readonly number[]): CadenceResult {
    const m = /^(\d{2}):(\d{2})$/.exec(str("time"));
    const once = kind === "one-off";
    return cadenceFrom(kind, m !== null ? { hour: Number(m[1]), minute: Number(m[2]) } : undefined, once ? str("due") : "", once && str("due") !== "" ? str("lead") : "", days, str("which") === "every");
  }

  /** What's wrong, on the form itself, where it's being looked at. */
  function sayOnForm(form: HTMLFormElement, text: string): void {
    const el = form.querySelector(".form-error");
    if (el === null) sayInPlace(text);
    else el.textContent = text;
  }

  function firstRun(): string {
    return `
      <section class="firstrun">
        <h2>Nothing on your list yet</h2>
        <p>Say what you want to keep up with, and cycle-in shows it when it's due.</p>
        <p>
          <button class="do primary" data-action="open-quickstart">Walk me through it</button>
          <button class="do" data-action="open-add">Add an item…</button>
          <button class="do" data-action="import">Import backup…</button>
        </p>
      </section>`;
  }

  // ── render ───────────────────────────────────────────────────────────────

  /** What's folded open, which a redraw of the same page keeps open: a sync can finish while it's being read.
   * Known by its class, or by what it says. */
  const foldName = (d: HTMLDetailsElement): string => (d.className !== "" ? d.className : (d.querySelector("summary")?.textContent ?? ""));
  let drawnAt: string | undefined;

  function render(): void {
    const folds = (): HTMLDetailsElement[] => [...root.querySelectorAll("details")];
    const open = new Set(drawnAt === location.hash ? folds().filter((d) => d.open).map(foldName) : []);
    draw();
    drawnAt = location.hash;
    for (const d of folds()) if (open.has(foldName(d))) d.open = true;
    for (const f of root.querySelectorAll<HTMLFormElement>("form.itemform")) previewEntry(f);
    hintShared();
  }

  /** Story S3 (ADR-0060): before it's saved, say that what goes in a shared category is shared. */
  function hintShared(): void {
    if (state.sharing === undefined) return;
    const names = new Set(state.sharedCategories.map((g) => g.category));
    const inUse = categoriesOf(state);
    for (const old of root.querySelectorAll(".shared-hint")) old.remove();
    if (names.size === 0) return;
    const say = (form: Element, name: string): void => {
      const p = document.createElement("p");
      p.className = "shared-hint";
      p.setAttribute("role", "status");
      p.textContent = `${name} is shared, so this will be too.`;
      (form.querySelector(".shared-slot") ?? form).append(p);
    };
    for (const f of root.querySelectorAll<HTMLInputElement>('form:not([data-form="share-accept"], [data-form="group-accept"]) input[name="category"], form[data-form="arrange"] input[name="name"]')) {
      const said = f.form !== null && f.name === "category" ? formCategory(f.form) : f.value;
      const typed = said.trim() === "" && (f.placeholder === GENERAL || ["add", "qs"].includes(f.form?.dataset["form"] ?? "")) ? GENERAL : said;
      // The category it would really go in: matched as the form matches it, or as typed for a new name.
      const name = f.name === "name" ? typed.trim() : matchCategory(typed, inUse);
      if (names.has(name) && f.form !== null && f.form.dataset["cat"] !== name) say(f.form, name);
    }
  }

  function draw(): void {
    keepPublishForm();
    savePublish();
    saveGuide();
    const now = new Date();
    if (ui.picker !== undefined) {
      renderPicker(ui.picker);
      return;
    }
    if (isHandover(location.hash)) {
      // Story S1 (ADR-0061): over everything too, since it may be the first thing they see of cycle-in.
      histModel = undefined;
      root.innerHTML = handedHtml(offered(), new Set(Object.keys(state.items)));
      return;
    }
    if (location.hash === "#kept") {
      // Story O15: over everything, the QuickStart too; ← back returns to wherever that was.
      histModel = undefined;
      root.innerHTML = keptHtml(now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
      return;
    }
    if (ui.quick !== undefined) {
      renderQuickstart(ui.quick);
      return;
    }
    if (ui.guide !== undefined) {
      const g = ui.guide;
      const key = keyOpts();
      const opts = {
        address: new URL(import.meta.env.BASE_URL, location.href).href,
        hasPlan: backup !== undefined,
        error: g.error,
        site: g.id === "site" ? guideEntry()?.site : state.site,
        author: g.id === "site" ? guideEntry()?.author : state.postAuthor,
        ...(g.id === "site" && g.choose === true ? { choose: state.sites } : {}),
        ...(g.id === "site" && g.mode !== undefined ? { mode: g.mode, org: g.org, prefill: g.prefill, canShare: canShareText(), note: g.note ?? "" } : {}),
        candidates: g.id === "post" ? postCandidates(state) : [],
        ...(key !== undefined ? { key } : {}),
      };
      root.innerHTML =
        g.id === "site"
          ? guideHtml({ id: "site", step: g.steps[g.at] ?? "intro" }, g.at === 0, opts)
          : g.id === "post"
            ? guideHtml({ id: "post", step: g.steps[g.at] ?? "pick" }, g.at === 0, opts)
            : guideHtml({ id: "device", step: g.steps[g.at] ?? "backup" }, g.at === 0, opts);
      root.querySelector<HTMLElement>(".qs-card button.primary, .qs-card .qs-choices button")?.focus();
      return;
    }
    if (location.hash === "#history") {
      renderHistory(now);
      return;
    }
    if (location.hash === "#private") {
      histModel = undefined;
      const date = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
      root.innerHTML = demo ? demoOnHtml(date, statusHtml()) : privateHtml(date, statusHtml(), state, categoriesEver(events, full), privacyOf(events, full), backdrop?.photoCount() ?? { all: 0, private: 0 });
      return;
    }
    if (location.hash === "#sharing") {
      if (demo) {
        histModel = undefined;
        root.innerHTML = demoHiddenHtml(now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }), statusHtml());
        return;
      }
      renderSharing(now);
      return;
    }
    if (location.hash === "#saved") {
      renderSaved(now);
      return;
    }
    const detailId = itemRoute();
    if (detailId !== undefined) {
      recordOpened(detailId, now);
      renderItemDetail(detailId);
      return;
    }
    histModel = undefined;
    const focus = focusCategory();
    const cats = categoriesOf(state);
    // On a category's page, everything due in it; on the board, the first ones, with a way to the rest.
    const inFocus = focus !== undefined ? withUnder(state.categories, focus) : undefined;
    const every = selectOptions(state, now, { maxOptions: 500 }).filter((e) => e.reason !== "early" && (inFocus === undefined || inFocus.has(e.item.category)));
    const selection = focus !== undefined || ui.showAll === true ? every : selectOptions(state, now, {}).filter((e) => e.reason !== "early");
    const anyItems = Object.values(state.items).some((it) => !it.archived);

    const heading =
      focus !== undefined
        ? `<p class="day"><a href="#" data-action="unfocus">← all categories</a></p>`
        : `<h2 class="day">${esc(now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }))}</h2>`;

    // On an empty board the first-run buttons come first (importing a backup is one), then the card.
    const emptyBoard = !anyItems && state.logEntries.length === 0;
    const boardCard = movedTo === undefined && showWhatNext(state, whatNextSettings) ? whatNextCard("board") : "";

    root.innerHTML = `
      <div class="board">
        ${boardTopHtml({ heading, saved: state.savedPosts.length, sharing: state.sharing !== undefined, offers: state.sharedOffers.length }, focus === undefined && !emptyBoard ? dayBarHtml(state, cats, now) : "")}
        ${statusHtml()}
        ${backupBlock(now)}
        ${ui.whatNextOpen ? whatNextCard("opened") : emptyBoard ? "" : boardCard}
        ${addForm(cats)}
        ${
          !emptyBoard
            ? `
        ${
          focus !== undefined
            ? `${panelFor(focus, selection, cats, now)}${focusHistory(focus, cats, now)}`
            : `<div class="daycols"><div class="day-list">${dayHtml(selection, every.length - selection.length, cats, now)}</div>${yourTimeHtml(state, cats, ui.timePeriod ?? "day", now)}</div>`
        }`
            : `${movedTo === undefined ? firstRun() : ""}${ui.whatNextOpen ? "" : boardCard}`
        }
        <footer class="page">
          <a href="#kept">Where your things are kept</a>
          <a href="#private">Demo mode</a>
          <a href="about.html">About</a>
        </footer>
      </div>`;

    recordImpressions(selection, now);
  }

  /** Story K1: the plan question, or the line saying a backup is due, or nothing. */
  /** Story O8: the What next? card, with what's done from the log and this device's settings. */
  function whatNextCard(place: WhatNextPlace): string {
    const entries = whatNext(state, whatNextSettings);
    return entries.length > 0 ? whatNextHtml(entries, place) : "";
  }

  /** Story O10: open moving to another device, at its first step. The photos step only shows when
   * this device has photos. */
  /** Story W18: the open quick start, kept in this browser, without what was said on screen. */
  function saveGuide(): void {
    const g = ui.guide;
    if (g === undefined) {
      dropKey(guideKey);
      return;
    }
    writeKey(guideKey, JSON.stringify({ ...g, error: undefined, note: undefined }));
  }

  /** Story W18 (ADR-0057): Join a shared site, with the site from a partner's link. One that's
   * already yours goes straight to your name and key; nothing is added twice. */
  function startJoin(site: Site): void {
    startQuickStart("join");
    const g = ui.guide;
    if (g?.id !== "site") return;
    const mine = state.sites.find((s) => sameSite(s.site, site));
    ui.guide = mine !== undefined ? { ...g, slot: mine.slot, prefill: site, at: g.steps.indexOf("address") } : { ...g, prefill: site };
    render();
  }

  /** ADR-0068: an effort's research, on its own page, wherever it was asked for. */
  function openResearch(cat: string): void {
    delete ui.guide;
    delete ui.arrangeCat;
    delete ui.shareCat;
    delete ui.handCat;
    delete ui.researchError;
    ui.researchCat = cat;
    const page = `#focus/${encodeURIComponent(cat)}`;
    // Not by setting the hash: going to a page closes what's open on it.
    if (location.hash !== page) history.pushState(null, "", page);
    render();
    const title = root.querySelector<HTMLElement>("#research-title");
    title?.scrollIntoView({ block: "center" });
    root.querySelector<HTMLElement>('[data-form="research"]')?.closest(".sheet")?.querySelector<HTMLElement>("a.do")?.focus({ preventScroll: true });
  }

  function startQuickStart(id: QuickStartId): void {
    if (id === "share") return; // not built yet, and not on the card
    closeForms();
    delete ui.quick;
    delete ui.quickBackup;
    ui.whatNextOpen = false;
    if (id === "effort") {
      // Story O9: the walkthrough, opened on naming an effort.
      delete ui.guide;
      ui.quick = startEffort;
      ui.quickError = "";
      render();
      return;
    }
    if (id === "research") {
      const [first] = effortsToResearch(state);
      if (first !== undefined) openResearch(first);
      return;
    }
    if (id === "share-items") {
      // Story S2: the Sharing page is its own quick start; what's done is in the log.
      delete ui.guide;
      if (location.hash === "#sharing") render();
      else location.hash = "#sharing";
      return;
    }
    if (id === "shared-site" || id === "join") {
      // Story W18 (ADR-0056, ADR-0057): O11's steps for a site you share, or one shared with you,
      // always another site (W20) when you have one already.
      const slot = state.sites.length > 0 ? newSlot(state.sites) : FIRST_SLOT;
      ui.guide =
        id === "shared-site"
          ? { id: "site", mode: "share", steps: [...SHARE_STEPS], at: 0, error: "", slot, ...(state.sites.length > 0 ? { choose: true } : {}) }
          : { id: "site", mode: "join", steps: [...JOIN_STEPS], at: 0, error: "", slot };
      render();
      return;
    }
    if (id === "site") {
      // Story O11: once the address is in the log (from any device), it picks up at naming the site.
      // W20 (ADR-0055): with a site already, it asks first whether to change one or add another.
      const steps = [...SITE_STEPS];
      ui.guide = { id: "site", steps, at: 0, error: "", ...(state.sites.length > 0 ? { choose: true } : {}) };
      render();
      return;
    }
    if (id === "post") {
      // Story O13: choose an item, then W2's publish form on its page.
      ui.guide = { id: "post", steps: [...POST_STEPS], at: 0, error: "" };
      render();
      return;
    }
    const has = backdrop?.has() ?? false;
    ui.guide = { id: "device", steps: DEVICE_STEPS.filter((st) => st !== "photos" || has), at: 0, error: "" };
    render();
  }

  function backupBlock(now: Date): string {
    if (movedTo !== undefined && !ui.backupPlanOpen) return ""; // the notice asks for it
    const count = changeCount(events);
    if (ui.backupPlanOpen || askForPlan(backup, backupPending, count, now)) {
      return backupChoiceHtml(ui.backupPlanOpen ? backup : undefined, import.meta.env.BASE_URL);
    }
    return backup !== undefined && backupDue(backup, count, now) ? backupDueHtml(changesSince(count, backup)) : "";
  }

  /** Makes a backup and says what happened: on the status line, or (story O7) on the QuickStart's
   * last screen when it's made from the walkthrough's backup step. */
  async function doBackup(s: BackupSettings): Promise<void> {
    const now = new Date();
    const count = changeCount(events);
    const sent = await sendBackup(serializeBundle(events, now.toISOString()), s.how, now);
    const inWalk = ui.quick?.step === "backup";
    const device = ui.guide?.id === "device" ? ui.guide : undefined;
    if (sent === "cancelled") {
      if (device !== undefined) {
        device.error = "No backup made. Back up when you're ready.";
        render();
      } else if (inWalk) {
        ui.quickError = "No backup made. Back up now when you're ready, or choose Not now.";
        render();
      } else say("No backup made. Back up whenever you're ready.");
      return;
    }
    backup = backedUp(s, count, now);
    writeKey(BACKUP_KEY, JSON.stringify(backup));
    const told =
      sent === "shared"
        ? "Backed up. Keep it somewhere safe; importing it restores everything, here or on another device."
        : s.how === "email"
          ? "Backup saved as a file. Attach it to the email that just opened, and send it to yourself."
          : "Backup saved as a file. Move it into a folder you sync.";
    if (device !== undefined) {
      // Story O10: backed up, so on to the other device's steps.
      ui.guide = { ...device, at: device.at + 1, error: "" };
      ui.status = told;
      ui.statusError = false;
      render();
    } else if (inWalk) {
      ui.quickBackup = told;
      answer({ type: "backed-up" }, "");
    } else say(told);
  }

  function renderQuickstart(w: Walk): void {
    root.innerHTML = quickstartHtml(w, {
      error: ui.quickError,
      base: import.meta.env.BASE_URL,
      search: ui.bgSearch,
      adding: ui.bgAdding,
      subject: w.step === "bg-subject" ? backdrop?.subjectHtml(subjectActions()) : undefined,
      backupNote: w.step === "done" ? ui.quickBackup : undefined,
      categories: categoriesOf(state),
      canImport: Object.keys(state.items).length === 0 && state.logEntries.length === 0,
      whatNext: w.step === "done" ? whatNextCard("walk") : "",
    });
    // Each step's first field, or else its first button, takes the focus, so the keyboard (and a
    // screen reader) starts on the question.
    root.querySelector<HTMLElement>(".qs-card input:not([type=radio]):not([type=checkbox]):not([type=time]):not([type=date]):not([type=number]):not(.other input), .qs-card input:checked, .qs-card button.primary")?.focus();
  }

  /** UAT #17: after the subject moves, the picker keeps the focus, for the next tap or arrow key. */
  function refocusPick(): void {
    render();
    root.querySelector<HTMLElement>('.quickstart [data-bg="pick"]')?.focus();
  }

  /** One walkthrough answer. A step that doesn't move means the answer wasn't valid; `why` says so. */
  function answer(a: WalkAction, why: string): void {
    const w = ui.quick;
    if (w === undefined) return;
    const next = walk(w, a);
    if (next === w && a.type !== "back" && a.type !== "close") {
      ui.quickError = why;
      render();
      return;
    }
    ui.quickError = "";
    const p = written(w, next, DEFAULT_CONFIG.playerBase, newId);
    if (p !== undefined) {
      // ADR-0064: "Add it" adds it, there and then.
      ui.quick = next;
      markQuickstartSeen();
      void dispatch(
        // Story O9: the effort and its arrangement first, so the items land under it.
        ...p.arrange.map((x): EventInput => x),
        ...p.items.map((item): EventInput => ({ kind: "item-added", item })),
        ...p.loops.map((l): EventInput => ({ kind: "loop-step-set", ...l }))
      );
      return;
    }
    if (next.step === "closed") {
      markQuickstartSeen();
      delete ui.quick;
      delete ui.quickBackup;
      render();
      return;
    }
    ui.quick = next;
    render();
  }

  /** Story M3: add the chosen background, then go on; a failure stays on the step, said. */
  async function addBackground(how: BackgroundHow, run: (b: Backdrop) => Promise<string | undefined>): Promise<void> {
    if (backdrop === undefined || ui.bgAdding) return;
    ui.bgAdding = true;
    ui.quickError = "";
    render();
    const fail = await run(backdrop);
    ui.bgAdding = false;
    if (fail !== undefined) {
      ui.quickError = fail;
      render();
      return;
    }
    answer({ type: "bg-chosen", how }, "");
  }

  async function searchBackground(query: string): Promise<void> {
    ui.bgSearch = { query, hits: [], state: "busy" };
    render();
    const r = await searchPhotos(query);
    if (ui.bgSearch.query !== query) return; // a newer search has started
    ui.bgSearch = "hits" in r ? { query, hits: r.hits, state: "done" } : { query, hits: [], state: "failed", error: r.fail };
    if (ui.quick?.step === "bg-search") render();
  }

  function renderPicker(p: PickerState): void {
    const cats = categoriesOf(state);
    root.innerHTML = `
      <div class="board">
        <div class="top">
          <h1><a href="#" data-action="close-picker">cycle-in</a></h1>
          <span class="date">import a video</span>
          <nav><button data-action="close-picker">← board</button></nav>
        </div>
        ${statusHtml()}
        ${pickerHtml(p, cats)}
      </div>`;
  }

  /** Targeted refresh of just the node list + step count — leaves the
   * metadata form's typed-in values alone (they live in the DOM, not state). */
  function refreshPickNodes(): void {
    const p = ui.picker;
    if (p === undefined) return;
    const ol = root.querySelector<HTMLElement>("#picknodes");
    if (ol) ol.innerHTML = pickNodesHtml(p);
    const count = root.querySelector<HTMLElement>("#pickcount");
    if (count) count.textContent = String(selectedCount(p));
  }

  function stepCoords(s: BvStep): string {
    if (s.start === undefined) return "";
    return s.end !== undefined
      ? `${fmtClock(s.start)}–${fmtClock(s.end)}`
      : `from ${fmtClock(s.start)}`;
  }

  /** The ordered steps of a BV item, current one highlighted, with jump/advance
   * controls. Empty for a non-BV item. */
  function stepsPanel(item: ItemState): string {
    const p = stepProgress(item);
    if (p === undefined) return "";
    const rows = p.steps
      .map((s, i) => {
        const on = i === p.index;
        const coords = stepCoords(s);
        const ctl = on
          ? `<span class="chip step">current</span>`
          : `<button class="do" data-action="set-step" data-item="${esc(item.id)}" data-node="${esc(s.nodeId)}">Go here</button>`;
        // Story C2: one step at a time can be the one Start opens on a loop.
        const looping = item.loop?.nodeId === s.nodeId;
        const loopCtl = looping
          ? `<span class="chip step">⟲ looping</span>`
          : `<button class="do" data-action="open-loop" data-item="${esc(item.id)}" data-node="${esc(s.nodeId)}"
              aria-label="loop this step: ${esc(s.title)}">Loop this</button>`;
        const form =
          ui.loopForm?.itemId === item.id && ui.loopForm.nodeId === s.nodeId ? loopForm(item, s) : "";
        return `
          <li class="detstep${on ? " on" : ""}">
            <span class="stepno mono">${String(i + 1)}</span>
            <span class="name"><b>${esc(s.title)}</b>${coords !== "" ? `<small>${esc(coords)}</small>` : ""}</span>
            ${ctl}
            ${loopCtl}
            ${form}
          </li>`;
      })
      .join("");
    const advance =
      p.next !== undefined
        ? `<button class="do" data-action="advance" data-item="${esc(item.id)}">Advance to ${esc(p.next.title)} →</button>`
        : `<span class="chip">on the final step</span>`;
    const where =
      p.current !== undefined
        ? `on step ${String(p.index + 1)} of ${String(p.total)}`
        : `${String(p.total)} steps · not started`;
    const looped = item.loop !== undefined ? p.steps.find((s) => s.nodeId === item.loop?.nodeId) : undefined;
    const loopTools =
      looped !== undefined
        ? `<span class="stepnow">Start opens <b>${esc(looped.title)}</b> on a loop</span>
           <button class="do" data-action="clear-loop" data-item="${esc(item.id)}">Stop looping</button>`
        : "";
    return `
      <section class="panel steps">
        <header><h2>Steps</h2><span class="sub">${where}</span></header>
        <ol class="detsteps">${rows}</ol>
        <p class="paneltools">${advance}${loopTools}</p>
      </section>`;
  }

  /** Story C2 (ADR-0023): the show's player link, asked for once and kept, so Start can open
   * this step looping. */
  function loopForm(item: ItemState, step: BvStep): string {
    const known = item.loop?.playerUrl ?? "";
    return `
      <form class="inline-form" data-form="loop" data-item="${esc(item.id)}" data-node="${esc(step.nodeId)}">
        <label>player link <input type="url" name="playerUrl" required pattern="https?://.*" value="${esc(known)}"
          title="the show's branching-video player link, starting with http:// or https://"
          placeholder="https://…/player.html?config=…" /></label>
        <button class="do" type="submit">Loop this step</button>
        <button class="do" type="button" data-action="close-forms">Cancel</button>
        <span class="checkin-hint micro">Start will open ${esc(step.title)} looping, in a new tab</span>
      </form>`;
  }

  /** An item's visits, newest first: the day, then a time range when the
   * visit's end was seen, or its start time alone (story C3). */
  function visitList(visits: readonly Visit[]): string {
    if (visits.length === 0) return `<p class="empty">No visits yet.</p>`;
    const hm = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const rows = [...visits]
      .reverse()
      .map((v) => {
        const from = hm(v.start);
        const to = v.end === undefined ? from : hm(v.end);
        const when = to === from ? from : `${from}–${to}`;
        const how = v.opened ? ` <span class="chip">opened</span>` : "";
        return `<li><span class="when">${esc(fmtDay(dayKey(new Date(v.start))))}</span> <span class="what">${esc(when)}</span>${how}</li>`;
      })
      .join("");
    return `<ul class="detlog visits">${rows}</ul>`;
  }

  /** This item's logged time / check-ins, newest first. Each shows what it is: its link, its
   * note, both, or its time when it has neither (story C5). Check-ins on a step group under
   * that step, in step order, as branching-video check-ins do (ADR-0004), with entries on no
   * step after them. */
  function itemLogList(item: ItemState): string {
    // Story T2 (ADR-0029): removed entries stay listed, struck through, with Put back.
    const removedIds = new Set(state.removedEntries.map((l) => l.id));
    const entries = [...state.logEntries, ...state.removedEntries]
      .filter((l) => l.itemId === item.id)
      .sort((a, b) =>
        a.effectiveDay !== b.effectiveDay ? (a.effectiveDay < b.effectiveDay ? 1 : -1) : a.at < b.at ? 1 : -1
      );
    if (entries.length === 0) {
      return `<p class="empty">Nothing logged against this yet.</p>`;
    }
    const visits = deriveVisits(seen).get(item.id) ?? [];
    const row = (l: LogEntryState): string => {
      const amount = entryAmount(l);
      const what = `<span class="what">${checkinHtml(checkinShows(l, visits))}</span>`;
      if (removedIds.has(l.id)) {
        return `<li class="removed"><span class="when mono">${esc(fmtDay(l.effectiveDay))}</span> ${what}${
          amount !== "" ? ` <s class="amount mono">${esc(amount)}</s>` : ""
        } <span class="chip">removed</span> <button class="do small" data-action="put-back" data-entry="${esc(l.id)}" aria-label="Put back ${esc(entryWhat(l))}">Put back</button></li>`;
      }
      const editing = ui.editEntry === l.id;
      return `<li><span class="when mono">${esc(fmtDay(l.effectiveDay))}</span>${wasHtml(
        l.was?.effectiveDay !== undefined ? fmtDay(l.was.effectiveDay) : undefined
      )} ${what}${amount !== "" ? ` <span class="amount mono">${esc(amount)}</span>${wasHtml(l.was?.minutes !== undefined ? fmtMin(l.was.minutes) : undefined)}` : ""}${wasHtml(
        l.was?.category
      )}${
        editing
          ? editEntryForm(l)
          : ` <button class="do small" data-action="edit-entry" data-entry="${esc(l.id)}" aria-label="Edit ${esc(entryWhat(l))}">Edit…</button>${
              // Story W2: a check-in with something to say can be its own post.
              l.link !== undefined || l.notes !== undefined
                ? ` <button class="do small" data-action="publish-open" data-item="${esc(item.id)}" data-entry="${esc(l.id)}" aria-label="Create post about ${esc(entryWhat(l))}">Create post…</button>`
                : ""
            }${state.posts.some((p) => p.entryId === l.id) ? ` <span class="chip">published</span>` : ""}`
      }</li>`;
    };
    const steps = item.bvSource?.steps ?? [];
    const known = new Set(steps.map((s) => s.nodeId));
    const groups = steps
      .map((s, i) => {
        const mine = entries.filter((l) => l.nodeId === s.nodeId);
        if (mine.length === 0) return "";
        const looping = item.loop?.nodeId === s.nodeId ? ` <span class="chip step">⟲ looping</span>` : "";
        return `<li class="stepgroup"><div class="stephead"><span class="chip step">${esc(
          `step ${String(i + 1)} · ${s.title}`
        )}</span>${looping}</div><ul class="detlog">${mine.map(row).join("")}</ul></li>`;
      })
      .join("");
    const loose = entries.filter((l) => l.nodeId === undefined || !known.has(l.nodeId));
    const grouped = groups !== "" ? `<ul class="detlog stepgroups">${groups}</ul>` : "";
    const rest = loose.length > 0 ? `<ul class="detlog">${loose.map(row).join("")}</ul>` : "";
    return grouped + rest;
  }

  /** An entry's amount: "3h00", "12 reps", both, or "" (a bare check-in). */
  function entryAmount(l: LogEntryState): string {
    return [l.minutes !== undefined ? fmtMin(l.minutes) : "", l.reps !== undefined ? `${String(l.reps)} reps` : ""]
      .filter((x) => x !== "")
      .join(" · ");
  }

  /** Story T2: an entry named in words, for status lines and labels: "Sweep's 3h00 on Dec 13". */
  function entryWhat(l: LogEntryState): string {
    const owner = (l.itemId !== undefined ? state.items[l.itemId]?.name : undefined) ?? l.category;
    const amount = entryAmount(l);
    return `${owner}'s ${amount !== "" ? amount : "check-in"} on ${fmtDay(l.effectiveDay)}`;
  }

  /** Story T2: the edit box for one entry: its minutes and its day, Save and Cancel, and the removing
   * action set apart below them (design pass, 2026-12-22). ADR-0070: History opens the same box; for
   * a Done's own minutes it has no day (a Done's day isn't changed) and removes the Done instead. */
  function editEntryForm(l: LogEntryState, done?: ItemRow): string {
    return `
      <form class="inline-form entry-edit" data-form="edit-entry" data-entry="${esc(l.id)}">
        <div class="fields">
          <label>Minutes <input type="number" name="minutes" min="1" max="1440" step="1" value="${
            l.minutes !== undefined ? String(l.minutes) : ""
          }"${l.minutes !== undefined ? " required" : ""} /></label>${
            done !== undefined
              ? ""
              : `
          <label>Day <input type="date" name="day" value="${esc(l.effectiveDay)}" max="${esc(dayKey(new Date()))}" required /></label>`
          }
        </div>
        <div class="acts">
          <button class="do primary" type="submit">Save</button>
          <button class="do" type="button" data-action="close-forms">Cancel</button>
        </div>
        <div class="takeback">${
          done !== undefined
            ? removeDoneHtml(done)
            : `<button class="do" type="button" data-action="remove-entry" data-entry="${esc(l.id)}">Remove entry</button>`
        }</div>
      </form>`;
  }

  /** ADR-0070: removing a Done, from its edit box: one step to confirm, inside the box. */
  function removeDoneHtml(row: ItemRow): string {
    const minutes = row.change.kind === "done" ? row.change.minutes : undefined;
    if (ui.removeDoneAsk !== row.eventId)
      return `<button class="do" type="button" data-action="remove-done-ask" data-event="${esc(row.eventId)}" aria-label="Remove ${esc(row.name)}'s Done on ${esc(fmtDay(row.day))}…">Remove this Done…</button>`;
    return `<span class="confirm" role="group" aria-label="Remove this Done?">Remove this Done${minutes !== undefined ? ` and its ${esc(fmtMin(minutes))}` : ""}?
            <button class="do" type="button" data-action="remove-done" data-event="${esc(row.eventId)}">Remove</button>
            <button class="do" type="button" data-action="remove-done-keep">Keep</button></span>`;
  }

  /** ADR-0070: the box under a History row: a time entry's, or a Done's (its minutes, if it logged
   * any, and Remove this Done…). "" when the row has gone. */
  function histEditForm(row: string): string {
    const entry = state.logEntries.find((l) => l.id === row);
    if (entry !== undefined) return editEntryForm(entry);
    const done = itemHistory(seen, state).find((r) => r.eventId === row);
    if (done === undefined || done.change.kind !== "done") return "";
    const entryId = done.change.entryId;
    const own = entryId !== undefined ? state.logEntries.find((l) => l.id === entryId) : undefined;
    if (own !== undefined) return editEntryForm(own, done);
    return `
      <div class="inline-form entry-edit" role="group" aria-label="Edit ${esc(done.name)}'s Done on ${esc(fmtDay(done.day))}">
        <p class="fields">Done on ${esc(fmtDay(done.day))}, with no time logged.</p>
        <div class="acts"><button class="do" type="button" data-action="close-forms">Cancel</button></div>
        <div class="takeback">${removeDoneHtml(done)}</div>
      </div>`;
  }

  /** The step a new check-in documents: the looping step when the item loops one it still has
   * (story C2), since that's the step being practised; otherwise the current step. */
  function checkinStep(item: ItemState): { nodeId: string; label: string } | undefined {
    const steps = item.bvSource?.steps ?? [];
    const loopAt = item.loop !== undefined ? steps.findIndex((s) => s.nodeId === item.loop?.nodeId) : -1;
    const looped = steps[loopAt];
    if (looped !== undefined) {
      return { nodeId: looped.nodeId, label: `step ${String(loopAt + 1)} · ${looped.title} (looping)` };
    }
    const p = stepProgress(item);
    return p?.current !== undefined
      ? { nodeId: p.current.nodeId, label: `step ${String(p.index + 1)} · ${p.current.title}` }
      : undefined;
  }

  /** The check-in capture form (a `time-logged` with a link + the step it documents, see
   * `checkinStep`); shown when its item's form is open. */
  function checkinForm(item: ItemState): string {
    // Ryan's design pass (2026-12-23): Log time… and Add check-in… were two forms writing the same entry;
    // on the item's page they are this one.
    const step = checkinStep(item);
    return `
      <form class="itemform logform" data-form="checkin" data-item="${esc(item.id)}">
        <label>How many minutes? <input type="number" name="minutes" min="1" max="1440" step="1" inputmode="numeric" /></label>
        <label>A note <input type="text" name="notes" maxlength="200" autocomplete="off" placeholder="e.g. She liked the new food" /></label>
        <label>A link <input type="url" name="link" pattern="https?://.*"
          title="a web address starting with http:// or https://" placeholder="https://…" /></label>
        <details class="more-fields"><summary>More</summary>
          <label>Tags <input type="text" name="tags" maxlength="120" autocomplete="off" placeholder="comma, separated" /></label></details>
        <p>${step !== undefined ? `It goes with ${esc(step.label)}. ` : ""}Any of these, or none, to say you did it.</p>
        ${item.shared === true ? `<p>Shared: your note and minutes go to the others too.</p>` : ""}
        <p class="form-error" role="alert"></p>
        <p class="form-actions"><button class="do primary" type="submit">Save</button><button class="do" type="button" data-action="close-forms">Cancel</button></p>
      </form>`;
  }

  /** Yes to an item already here, from a backup or a list handed over: it stays in its category, and takes
   * the other person's name and how often. */
  function shareToo(o: SharedOffer, has: ItemState): EventInput[] {
    return [
      ...(has.archived ? [{ kind: "item-unarchived" as const, itemId: o.itemId }] : []),
      ...(has.name !== o.name ? [{ kind: "item-renamed" as const, itemId: o.itemId, name: o.name }] : []),
      ...(JSON.stringify(has.cadence) !== JSON.stringify(o.cadence) ? [{ kind: "cadence-changed" as const, itemId: o.itemId, cadence: o.cadence }] : []),
      // Theirs if they have one; if only you do, it goes to them with your yes.
      ...(o.howto !== undefined && o.howto !== has.howto ? [{ kind: "item-howto" as const, itemId: o.itemId, text: o.howto }] : []),
      { kind: "item-shared", itemId: o.itemId, name: o.name, cadence: o.cadence, ...(o.howto === undefined && has.howto !== undefined ? { howto: has.howto } : {}), ...(has.lastDoneDay !== undefined ? { lastDoneDay: has.lastDoneDay } : {}) },
    ];
  }

  /** This device's key is in, so the link that brought someone here has done its work. */
  function joinedNow(): void {
    if (readKey(JOINING_KEY) === undefined) return;
    writeKey(JOINED_KEY, "1");
    dropKey(JOINING_KEY);
  }

  /** Story S2 (ADR-0059): from now on, this item is shared. */
  function shareItem(it: ItemState): void {
    if (it.shared === true || state.sharing === undefined) return;
    delete ui.shareAsk;
    ui.status = `${it.name} is shared${it.howto !== undefined ? ", with its how-to" : ""}. From now on, when you do it, your time and your notes on it go too.`;
    ui.statusError = false;
    void dispatch(shareInput(it, sharedCategory(it.category)));
  }

  /** Said wherever time or a note is typed on a shared item. */
  const sharedHint = (item: ItemState): string => (item.shared === true ? `<span class="checkin-hint micro">Shared: your note and minutes go to the others too</span>` : "");

  /** Story S2: what the person you share this item with did on it. */
  function othersPanel(itemId: string): string {
    const theirs = state.sharedCheckins.filter((c) => c.itemId === itemId);
    return theirs.length > 0
      ? `<section class="panel" aria-labelledby="item-others"><header><h2 id="item-others">done by others</h2></header>${othersHtml(theirs, new Date())}</section>`
      : "";
  }

  function renderItemDetail(id: string): void {
    const item = state.items[id];
    const topBar = `
      <div class="top">
        <h1><a href="#">cycle-in</a></h1>
        <span class="date">item</span>
        <nav><a href="#">← board</a></nav>
      </div>
      ${statusHtml()}`;
    if (item === undefined) {
      root.innerHTML = `
        <div class="board">
          ${topBar}
          <section class="firstrun">
            <h2>Not found</h2>
            <p>That item doesn't exist (it may have been removed).</p>
            <p><a href="#">← back to the board</a></p>
          </section>
        </div>`;
      return;
    }
    const cats = categoriesOf(state);
    const sub =
      item.subCategory !== undefined ? ` · ${esc(item.subCategory)}` : "";
    const holdVerb = item.held
      ? `<button class="do" data-action="release" data-item="${esc(item.id)}">Release hold</button>`
      : `<button class="do" data-action="hold" data-item="${esc(item.id)}">Hold on list</button>`;
    const archiveVerb = item.archived
      ? `<button class="do" data-action="unarchive" data-item="${esc(item.id)}">Unarchive</button>`
      : `<button class="do" data-action="archive" data-item="${esc(item.id)}">Archive</button>`;
    const show =
      item.bvSource !== undefined
        ? `<span class="sub">from ${esc(item.bvSource.showTitle)}</span>`
        : "";
    root.innerHTML = `
      <div class="board">
        ${topBar}
        <section class="balance detail item-detail">
          ${item.archived ? `<div class="head"><span class="chip">archived</span></div>` : ""}
          <h2 class="detname">
            <span class="dot" style="background:${catColor(item.category, cats)}"></span>
            ${esc(item.name)}
          </h2>
          <p class="detmeta">${sameName(item.name, item.category) && sub === "" ? "" : `${esc(item.category)}${sub} · `}${esc(oftenText(item.cadence))} ${show}</p>
          ${item.howto !== undefined ? `<p class="detmeta">${howtoHtml(item.howto)}</p>` : ""}
          ${item.shared === true ? `<p class="detmeta">Shared${item.lastDoneDay !== undefined ? ` · ${esc(lastDoneText(item, state, new Date()))}` : ""}</p>` : ""}
          <!-- Ryan's design pass (2026-12-23): doing it first, then changing it, then the rest, each
               form opening under the row it came from. -->
          <div class="verbs-do">
            ${doneControl(item)}
            <button class="do" data-action="start" data-item="${esc(item.id)}">Start</button>
            <button class="do" data-action="open-checkin" data-item="${esc(item.id)}">Log time…</button>
          </div>
          ${ui.checkinItem === item.id ? checkinForm(item) : ""}
          <div class="verbs-change" role="group" aria-labelledby="change-${esc(item.id)}">
            <span class="verbs-label" id="change-${esc(item.id)}">Change</span>
            <button class="do" data-action="open-cadence" data-item="${esc(item.id)}" aria-label="Change how often…">How often…</button>
            <button class="do" data-action="open-category" data-item="${esc(item.id)}" aria-label="Change category…">Category…</button>
            <button class="do" data-action="open-howto" data-item="${esc(item.id)}" aria-label="${item.howto !== undefined ? "Change" : "Write"} how-to…">How-to…</button>
          </div>
          ${categoryForm(item, cats)}
          ${howtoForm(item)}
          ${verbsFor(item)}
          <div class="verbs-rest">
            ${holdVerb}
            ${shareVerb(item)}
            <button class="do" data-action="publish-open" data-item="${esc(item.id)}">Create a post…</button>
            ${archiveVerb}
          </div>
        </section>
        ${publishPanel()}
        ${savedHtml(state.savedPosts.filter((p) => p.itemId === item.id))}
        ${postsHtml(state.posts.filter((p) => p.itemId === item.id), postSite, state.sites.length > 1)}
        ${stepsPanel(item)}
        ${othersPanel(item.id)}
        <section class="panel item-log" aria-labelledby="item-log">
          <header><h2 id="item-log">Time and notes</h2></header>
          ${itemLogList(item)}
        </section>
        <details class="panel item-visits">
          <summary><h2>Visits</h2> <span class="sub">when you opened, started or finished it</span></summary>
          ${visitList(deriveVisits(seen).get(item.id) ?? [])}
        </details>
      </div>`;
  }

  /** Story S4 (ADR-0063): how it's done, saying who else will see it. */
  function howtoForm(item: ItemState): string {
    if (ui.howtoItem !== item.id) return "";
    return `
      <form class="itemform" data-form="howto" data-item="${esc(item.id)}">
        <label>How do you do it? <textarea name="howto" rows="3" maxlength="${String(MAX_HOWTO)}" placeholder="e.g. Two scoops. The bag is in the pantry.">${esc(item.howto ?? "")}</textarea></label>
        <p>${item.shared === true ? "Shared: the others see this too, and can change it." : "It goes along if you share this or hand it over."}</p>
        <p class="form-actions"><button class="do primary" type="submit">Save</button><button class="do" type="button" data-action="close-forms">Cancel</button></p>
      </form>`;
  }

  /** Story O14 (ADR-0048): change an item's category, with the time it logged unless unticked. */
  function categoryForm(item: ItemState, cats: readonly string[]): string {
    if (ui.categoryItem !== item.id) return "";
    const ids = new Set(entriesToMove(state, item));
    const minutes = state.logEntries.reduce((n, l) => n + (ids.has(l.id) ? (l.minutes ?? 0) : 0), 0);
    const bring =
      ids.size === 0
        ? ""
        : `<label class="pick-line"><input type="checkbox" name="bring" checked /> bring what it logged along${minutes > 0 ? ` (${esc(fmtMin(minutes))})` : ""}</label>`;
    return `
      <form class="itemform" data-form="category" data-item="${esc(item.id)}">
        ${partOfHtml(cats, item.category, [], "")}
        ${bring}
        <p class="form-error" role="alert"></p>
        <p class="form-actions"><button class="do primary" type="submit">Save</button><button class="do" type="button" data-action="close-forms">Cancel</button></p>
      </form>`;
  }

  /** Story W2: the publish form or preview, on the page it was opened from (story W12: an item's
   * page, History or a focus page). */
  function publishPanel(): string {
    const p = ui.publish;
    const ask = ui.publishAsk;
    if (p !== undefined && ask?.place === location.hash)
      return oneAtATimeHtml(postAbout(p)?.name ?? "something else", "item" in ask.about ? ask.about.item.name : ask.about.category, p.postId !== undefined);
    return p?.place === location.hash && p.atTop !== true ? publishForm(p) : "";
  }

  /** Story W10: whether the form or its question was opened from a focus page's saved posts, which it
   * then shows above, not in the list of entries. */
  function fromSaved(): boolean {
    const ask = ui.publishAsk;
    return ask !== undefined ? ask.saved !== undefined : ui.publish?.postId !== undefined && ui.publish.row === undefined;
  }

  /** Story W13: the top of every page: the post brought back here, or a line to it from elsewhere. */
  function publishTop(): string {
    const p = ui.publish;
    if (p === undefined) return "";
    if (p.place !== location.hash) return unfinishedHtml(postAbout(p)?.name ?? "something", p.postId !== undefined);
    return p.atTop === true && ui.publishAsk === undefined ? publishForm(p) : "";
  }

  function publishForm(p: PublishUi): string {
    // ADR-0054: the preview is exactly what will be committed, so a name changed since it was
    // written (here or on another device) is written in afresh, keeping its folder and date.
    if (p.stage === "preview" && p.preview !== undefined && p.preview.author !== publishEntry(p)?.author) {
      const fresh = makePreview(p, { dir: p.preview.dir, date: p.preview.date });
      if (typeof fresh === "object") {
        dropFiles(p);
        p.preview = fresh;
      }
    }
    const about = postAbout(p);
    const onItem = p.itemId !== undefined && itemRoute() === p.itemId;
    const sites = state.sites.length > 1 ? { all: state.sites, slot: publishEntry(p)?.slot ?? FIRST_SLOT } : undefined;
    return publishHtml(p, publishEntry(p)?.site, onItem && p.entryId !== undefined ? "this check-in" : about !== undefined ? `“${about.name}”` : "this", publishWays(), sites);
  }

  /** Story W20 (ADR-0055): the site a post being written goes to: the one picked, else the site that
   * item's last post went to, else the first. */
  function publishEntry(p: PublishUi | undefined): SiteEntry | undefined {
    const sites = state.sites;
    const picked = p?.slot !== undefined ? sites.find((s) => s.slot === p.slot) : undefined;
    if (picked !== undefined) return picked;
    const last = p?.itemId !== undefined ? [...state.posts].reverse().find((x) => x.itemId === p.itemId) : undefined;
    const went = last !== undefined ? siteOfPost(last, sites) : undefined;
    return (went !== undefined && sites.includes(went) ? went : undefined) ?? sites[0];
  }

  /** Story W20: the site picked for a post, to keep with it when it's saved; none if it wasn't picked. */
  function pickedSite(p: PublishUi): { site?: string } {
    const s = p.slot !== undefined ? state.sites.find((x) => x.slot === p.slot) : undefined;
    return s !== undefined ? { site: repoUrl(s.site) } : {};
  }

  /** The slot of a site kept with a post, if it's still one of yours. */
  function slotOf(site: string | undefined): string | undefined {
    const s = site !== undefined ? parseSite(site) : undefined;
    return s !== undefined ? state.sites.find((x) => sameSite(x.site, s))?.slot : undefined;
  }

  /** The site O11 is on: the one it's changing, none while adding one, else the first. */
  function guideEntry(): SiteEntry | undefined {
    const g = ui.guide;
    return g?.id === "site" && g.slot !== undefined ? state.sites.find((s) => s.slot === g.slot) : state.sites[0];
  }

  /** The site a key is about: the post's being written, else O11's. */
  function workingEntry(): SiteEntry | undefined {
    return ui.publish !== undefined ? publishEntry(ui.publish) : guideEntry();
  }

  /** Where a published post lives, for its link and details. */
  function postSite(p: PublishedPost): Site | undefined {
    return siteOfPost(p, state.sites)?.site;
  }

  /** Story W11: this device's key for the site, for the quick starts. */
  function keyOpts(): KeyOpts | undefined {
    const site = workingEntry()?.site;
    if (site === undefined) return undefined;
    const same = sameAddress(location.href, site);
    const has = same ? undefined : keyFor(siteKeys, site);
    return { same, ...(has !== undefined ? { has: repoName(site) } : {}), ...(ui.keyForm !== undefined ? { form: ui.keyForm } : {}) };
  }

  /** Story W11: whether this device has a key for the site, and may keep one. */
  function publishWays(): PublishWays {
    const site = workingEntry()?.site;
    const same = site !== undefined && sameAddress(location.href, site);
    const key = same ? undefined : keyFor(siteKeys, site);
    return {
      ...(key !== undefined && site !== undefined ? { key: repoName(site) } : {}),
      ...(ui.publishing === true ? { busy: true } : {}),
      addKey: same ? "same-address" : "can",
      ...(ui.keyForm !== undefined ? { keyForm: ui.keyForm } : {}),
    };
  }

  /** Story W2: the post is on the site, so it goes in the log. W11: with the commit cycle-in made. */
  function recordPublished(p: PublishUi, v: NonNullable<PublishUi["preview"]>, said: string, commit?: string): void {
    const about = postAbout(p);
    const went = publishEntry(p);
    dropPublish();
    ui.status = said;
    ui.statusError = false;
    ui.statusDetail = { status: said, dir: v.dir };
    void dispatch({
      kind: "post-published",
      ...(p.itemId !== undefined ? { itemId: p.itemId } : { category: p.category ?? v.category }),
      dir: v.dir,
      title: v.title,
      item: about?.slug ?? slugify(v.title),
      ...(p.entryId !== undefined ? { entryId: p.entryId } : {}),
      ...(p.postId !== undefined ? { postId: p.postId } : {}),
      ...(commit !== undefined ? { commit } : {}),
      ...(went !== undefined ? { site: repoUrl(went.site) } : {}),
    }).then(tidyPostPhotos);
  }

  /** Story W11 (ADR-0046): the post and its photos in one commit, with this device's key. */
  async function publishWithKey(): Promise<void> {
    const p = ui.publish;
    const v = p?.preview;
    const site = publishEntry(p)?.site;
    const key = site !== undefined && !sameAddress(location.href, site) ? keyFor(siteKeys, site) : undefined;
    if (p === undefined || v === undefined || site === undefined || key === undefined || ui.publishing === true) return;
    const photos = p.photos.map((ph) => ph.blob);
    if (photos.some((b) => b === undefined)) return;
    ui.publishing = true;
    p.error = "";
    render();
    try {
      const commit = await commitFiles(
        site,
        key,
        [
          { path: `posts/${v.dir}/index.md`, content: v.markdown },
          ...photos.flatMap((b, i) => (b !== undefined ? [{ path: `posts/${v.dir}/${imageFile(i + 1)}`, content: b }] : [])),
        ],
        `Post: ${v.title}`
      );
      delete ui.publishing;
      if (ui.publish === p) recordPublished(p, v, `Published. It's on your site in a minute or two, at ${postUrl(site, v.dir)}`, commit);
    } catch (e) {
      delete ui.publishing;
      p.error = refusal(e instanceof GitHubRefused ? e.status : 0, site);
      render();
    }
  }

  /** What a post is about: its item, or (ADR-0049) the category its time was logged on. */
  function postAbout(p: PublishUi): { name: string; category: string; slug: string } | undefined {
    const item = p.itemId !== undefined ? state.items[p.itemId] : undefined;
    if (item !== undefined) return { name: item.name, category: item.category, slug: itemSlugFor(state.posts, item.id, item.name) };
    return p.category !== undefined ? { name: p.category, category: p.category, slug: slugify(p.category) } : undefined;
  }

  /** Story W2: what a new post starts with: the item's name, or for a check-in its note; the
   * check-in's link, or the item's own YouTube video. */
  function publishStart(about: PostAbout, entryId: string | undefined, place = location.hash): PublishUi {
    const item = "item" in about ? about.item : undefined;
    const name = "item" in about ? about.item.name : about.category;
    const entry = entryId !== undefined ? state.logEntries.find((l) => l.id === entryId) : undefined;
    const videoId = item?.bvSource?.steps[0]?.videoId;
    const video = entry?.link ?? (videoId !== undefined ? `https://youtu.be/${videoId}` : "");
    const note = entry?.notes ?? "";
    const title = entry !== undefined && note !== "" ? `${name}: ${note.length > 60 ? `${note.slice(0, 57)}…` : note}` : name;
    const fields = { title, tags: "", video, notes: note };
    return {
      key: newId(),
      place,
      ...("item" in about ? { itemId: about.item.id } : { category: about.category }),
      ...(entryId !== undefined ? { entryId } : {}),
      stage: "edit",
      fields,
      start: fields,
      photos: [],
      error: "",
    };
  }

  /** Story W2: what will be committed, or what's wrong with it. `as`: the folder and date of a preview
   * brought back (story W13), which may already be on GitHub. */
  function makePreview(p: PublishUi, as?: { dir: string; date: string }): NonNullable<PublishUi["preview"]> | string | undefined {
    const site = publishEntry(p)?.site; // W20: the site this post goes to
    const about = postAbout(p);
    if (site === undefined || about === undefined) return undefined;
    if (p.photos.some((ph) => ph.blob === undefined)) return "Some of this post's photos aren't on this device. Import them, or remove them from the post.";
    const c = checkDraft({
      title: p.fields.title,
      item: about.slug,
      itemName: about.name,
      category: about.category,
      tags: p.fields.tags.split(","),
      video: p.fields.video,
      notes: p.fields.notes,
      images: p.photos.map((ph) => ({ file: "", alt: ph.alt })),
    });
    if (!c.ok) return c.error;
    const now = new Date();
    const date = as?.date ?? localIso(now);
    const dir = as?.dir ?? postDir(now, c.draft.title, new Set(state.posts.map((x) => x.dir)));
    const author = publishEntry(p)?.author;
    const markdown = postMarkdown(c.draft, date, author);
    const fits = fitsInLink(site, dir, markdown);
    const photos = c.draft.images ?? [];
    return {
      dir,
      date,
      markdown,
      ...(author !== undefined ? { author } : {}),
      url: newFileUrl(site, dir, markdown, fits),
      fits,
      title: c.draft.title,
      category: c.draft.category,
      tags: c.draft.tags,
      ...(c.draft.video !== undefined ? { video: c.draft.video } : {}),
      notes: c.draft.notes,
      alts: photos.map((i) => i.alt),
      ...(photos.length > 0
        ? {
            files: [
              { name: "index.md", url: URL.createObjectURL(new Blob([markdown], { type: "text/markdown" })) },
              ...p.photos.map((ph, i) => ({ name: imageFile(i + 1), url: ph.url })),
            ],
            upload: uploadUrl(site, dir),
            ...(canShareFiles(postFiles(markdown, p.photos)) ? { share: "can" as const } : {}),
          }
        : {}),
    };
  }

  /** Story W3: the preview's saved files, freed when it changes or closes. */
  function dropFiles(p: PublishUi | undefined): void {
    for (const f of p?.preview?.files ?? []) if (f.name === "index.md") URL.revokeObjectURL(f.url);
  }

  /** Story W2, W12, W13: open the publish form for something, or ask about the one that's unfinished. */
  function openPublish(about: PostAbout, entryId: string | undefined, row: string | undefined): void {
    const where = { place: location.hash, ...(row !== undefined ? { row } : {}) };
    if (ui.publish !== undefined) ui.publishAsk = { about, ...where, ...(entryId !== undefined ? { entryId } : {}) };
    else ui.publish = { ...publishStart(about, entryId), ...where };
    if (row !== undefined) ui.histPosting = true; // the rows keep their size (UAT finding 34)
    render();
    root.querySelector<HTMLElement>(".publish input, .publish button.primary")?.focus({ preventScroll: row !== undefined });
  }

  /** Story W13: whether the post kept on this device is this page's own; another tab's is left alone. */
  let postKept = false;
  function forgetPublish(): void {
    if (!postKept) return;
    postKept = false;
    dropKey(postDraftKey);
    history.scrollRestoration = "auto";
  }

  /** Stories W10 and W13: which posts' photos this device holds. */
  const photosHere = new Set<string>();
  async function putPostPhoto(id: string, blob: Blob): Promise<void> {
    const s = await postPhotos;
    if (s === undefined) throw new Error("This browser can't keep photos.");
    await s.put(id, blob);
    photosHere.add(id);
  }
  function removePostPhotos(ids: readonly string[]): void {
    for (const id of ids) photosHere.delete(id);
    if (ids.length > 0) void postPhotos?.then((s) => s?.remove(ids)).catch(() => undefined);
  }
  /** Those of a post being let go of, unless a saved post has them. */
  function unsavedPhotos(ids: readonly string[]): string[] {
    const saved = new Set(full.savedPosts.flatMap((x) => x.photos.map((ph) => ph.id)));
    return ids.filter((id) => !saved.has(id));
  }
  /** Story W10: let go of photos whose posts were published or deleted here or on another device, but
   * not those of a post being written, in this tab or another. Photos of posts this device doesn't
   * know yet stay: the photos file may be imported before the log. */
  function tidyPostPhotos(): void {
    const inUse = new Set([...(ui.publish?.photos ?? []), ...(parseDraft(readKey(postDraftKey))?.photos ?? [])].map((x) => x.id));
    removePostPhotos(full.droppedPostPhotos.filter((id) => photosHere.has(id) && !inUse.has(id)));
  }

  /** A post's photos from this device; one that isn't here comes back without its picture. */
  async function readPostPhotos(list: readonly { id: string; alt: string }[]): Promise<PublishPhoto[]> {
    const s = await postPhotos?.catch(() => undefined);
    const out: PublishPhoto[] = [];
    for (const k of list) {
      const blob = await s?.get(k.id).catch(() => undefined);
      out.push(blob !== undefined ? { id: k.id, blob, url: URL.createObjectURL(blob), alt: k.alt } : { id: k.id, url: "", alt: k.alt });
    }
    return out;
  }

  const writing = (): boolean => ui.publish !== undefined;

  /** Story W10: open a saved post in the form, or ask about the one that's unfinished. */
  async function openSaved(s: SavedPost): Promise<void> {
    const item = s.itemId !== undefined ? state.items[s.itemId] : undefined;
    const category = s.category !== undefined ? currentName(state.categories, s.category) : undefined;
    const about = item !== undefined ? { item } : category !== undefined ? { category } : undefined;
    if (about === undefined) return;
    const place = location.hash;
    if (ui.publish !== undefined) {
      if (ui.publish.postId === s.id) {
        // It's the unfinished one: show it here.
        delete ui.publish.row;
        delete ui.publish.atTop;
        ui.publish.place = place;
      } else ui.publishAsk = { about, place, saved: s.id };
    } else {
      const photos = await readPostPhotos(s.photos);
      if (writing() || location.hash !== place) {
        for (const ph of photos) if (ph.url !== "") URL.revokeObjectURL(ph.url);
        return;
      }
      const fields = { title: s.title, tags: s.tags.join(", "), video: s.video ?? "", notes: s.notes };
      const savedSlot = slotOf(s.site); // W20: the site picked for it, if still yours
      ui.publish = {
        key: newId(),
        place,
        postId: s.id,
        ...(item !== undefined ? { itemId: item.id } : { category: category ?? "" }),
        ...(s.entryId !== undefined ? { entryId: s.entryId } : {}),
        ...(savedSlot !== undefined ? { slot: savedSlot } : {}),
        stage: "edit",
        fields,
        start: fields,
        startPhotos: photosKey(photos),
        photos,
        error: "",
      };
    }
    render();
    root.querySelector<HTMLElement>(".publish input, .publish button.primary")?.focus();
  }

  /** Go on to what was asked for while another post was unfinished. */
  function openAsked(ask: NonNullable<UiState["publishAsk"]>): void {
    if (ask.saved === undefined) {
      openPublish(ask.about, ask.entryId, ask.row);
      return;
    }
    const s = state.savedPosts.find((x) => x.id === ask.saved);
    if (s !== undefined) void openSaved(s);
    else render();
  }

  /** Story W10 (ADR-0051): keep the post in the log, its photos on this device. Whether it's saved. */
  async function keepPost(): Promise<boolean> {
    const p = ui.publish;
    if (p === undefined || p.saving === true) return false;
    keepPublishForm();
    const fail = (why: string): false => {
      p.error = why;
      if (p.place === location.hash && ui.publishAsk === undefined) render();
      else say(why, true);
      return false;
    };
    if (p.reading !== undefined) return fail("The photos are still being cleaned. Save again in a moment.");
    const was = p.postId !== undefined ? state.savedPosts.find((x) => x.id === p.postId) : undefined;
    const video = p.fields.video.trim();
    const post = {
      ...(p.itemId !== undefined ? { itemId: p.itemId } : { category: p.category ?? GENERAL }),
      ...(p.entryId !== undefined ? { entryId: p.entryId } : {}),
      title: p.fields.title.trim(),
      tags: p.fields.tags.split(",").map((x) => x.trim()).filter((x) => x !== ""),
      ...(video !== "" ? { video } : {}),
      notes: p.fields.notes.replace(/\r\n/g, "\n"),
      photos: p.photos.map((ph) => ({ id: ph.id, alt: ph.alt.trim() })),
      ...pickedSite(p),
    };
    if (was === undefined || !samePost(was, post)) {
      p.saving = true;
      try {
        // Kept as they were added, but a saved post can't count on that having worked.
        for (const ph of p.photos) if (ph.blob !== undefined) await putPostPhoto(ph.id, ph.blob);
        await dispatch({ kind: "post-saved", postId: was?.id ?? newId(), ...post });
      } catch {
        return fail("This device couldn't keep the post, so it isn't saved. It may be short of space.");
      } finally {
        delete p.saving;
      }
    }
    dropPublish();
    tidyPostPhotos();
    const about = postAbout(p);
    say(`Saved, not published. It's under saved posts on ${about?.name ?? "its item"}'s ${p.itemId !== undefined ? "page" : "focus page"}.`);
    return true;
  }

  /** Story W13 (ADR-0050): keep the post being written on this device, as it stands. */
  function savePublish(): void {
    const p = ui.publish;
    if (p === undefined || !touched(p)) {
      forgetPublish();
      return;
    }
    postKept = true;
    const v = p.stage === "preview" ? p.preview : undefined;
    writeKey(
      postDraftKey,
      serializeDraft({
        ...(p.postId !== undefined ? { postId: p.postId } : {}),
        ...(p.itemId !== undefined ? { itemId: p.itemId } : {}),
        ...(p.category !== undefined ? { category: p.category } : {}),
        ...(p.entryId !== undefined ? { entryId: p.entryId } : {}),
        fields: p.fields,
        photos: p.photos.map((ph) => ({ id: ph.id, alt: ph.alt })),
        ...(v !== undefined ? { previewed: { dir: v.dir, date: v.date } } : {}),
        ...pickedSite(p),
      })
    );
    // Brought back at the top of the page, so a reload shouldn't scroll past it.
    history.scrollRestoration = "manual";
  }

  /** Story W13: after a reload, the post that was being written, with its photos and its preview. */
  async function restorePublish(): Promise<void> {
    const d = parseDraft(readKey(postDraftKey));
    const photos = await postPhotos?.catch(() => undefined);
    for (const id of (await photos?.ids().catch(() => [])) ?? []) photosHere.add(id);
    tidyPostPhotos();
    if (d === undefined || (d.itemId !== undefined && state.items[d.itemId] === undefined)) return;
    if (d.previewed !== undefined && state.posts.some((x) => x.dir === d.previewed?.dir)) return; // recorded since
    postKept = true;
    const { photos: kept, previewed, postId, site: picked, ...rest } = d;
    // Published or deleted on another device since, what's being written here is a post of its own.
    const still = postId !== undefined && state.savedPosts.some((x) => x.id === postId);
    const p: PublishUi = { ...rest, key: newId(), place: location.hash, atTop: true, stage: "edit", photos: [], error: "" };
    if (still) p.postId = postId;
    const slot = slotOf(picked);
    if (slot !== undefined) p.slot = slot;
    // A saved post's missing photo may be on another device, so it keeps its place.
    p.photos = (await readPostPhotos(kept)).filter((ph) => still || ph.blob !== undefined);
    if (p.photos.length < kept.length) p.error = "Some of this post's photos couldn't be brought back. Add them again.";
    const preview = previewed !== undefined && p.error === "" ? makePreview(p, previewed) : undefined;
    ui.publish = typeof preview === "object" ? { ...p, stage: "preview", preview } : p;
  }

  /** Close the publish panel, freeing its photos' and files' object URLs. */
  function dropPublish(): void {
    const p = ui.publish;
    if (p === undefined) return;
    dropFiles(p);
    for (const ph of p.photos) if (ph.url !== "") URL.revokeObjectURL(ph.url);
    removePostPhotos(unsavedPhotos(p.photos.map((ph) => ph.id)));
    // Chosen from a list: that's finished too.
    delete ui.histPosting;
    delete ui.publishAsk;
    delete ui.publish;
    delete ui.keyForm;
    forgetPublish();
  }

  /** The publish form's fields and photo descriptions as typed, so a re-render keeps them. */
  function keepPublishForm(): void {
    const p = ui.publish;
    const form = root.querySelector<HTMLFormElement>('form[data-form="publish"]');
    if (p === undefined || form === null || form.dataset["key"] !== p.key) return;
    const data = new FormData(form);
    const val = (name: string): string => {
      const v = data.get(name);
      return typeof v === "string" ? v : "";
    };
    p.fields = { title: val("title"), tags: val("tags"), video: val("video"), notes: val("notes") };
    // W20: the site picked, when there's a choice.
    if (state.sites.some((s) => s.slot === val("site"))) p.slot = val("site");
    // By photo, not by place: one may have just been removed.
    for (const el of form.querySelectorAll<HTMLInputElement>("input[data-photo]")) {
      const ph = p.photos.find((x) => x.id === el.dataset["photo"]);
      if (ph !== undefined) ph.alt = el.value;
    }
  }

  /** Story W3: clean the chosen photos on this device (ADR-0042's post, M1's redraw) and add them. */
  async function addPublishPhotos(files: File[]): Promise<void> {
    const p = ui.publish;
    if (p === undefined) return;
    keepPublishForm();
    const room = MAX_IMAGES - p.photos.length;
    const take = files.slice(0, Math.max(0, room));
    p.reading = take.length;
    p.error = files.length > take.length ? `At most ${String(MAX_IMAGES)} photos in a post; the rest were left out.` : "";
    render();
    for (const f of take) {
      try {
        const ph = await readPhoto(f, IMAGE_SIDE);
        if (ui.publish !== p) return;
        const id = newId();
        void putPostPhoto(id, ph.blob).catch(() => undefined);
        p.photos.push({ id, blob: ph.blob, url: URL.createObjectURL(ph.blob), alt: "" });
      } catch (e) {
        p.error = e instanceof Error ? e.message : "That file isn't a photo this browser can read.";
      }
      p.reading = (p.reading ?? 1) - 1;
    }
    delete p.reading;
    render();
    root.querySelector<HTMLInputElement>(`.pub-photo:nth-of-type(${String(p.photos.length)}) input`)?.focus();
  }

  /** Story W14: every saved post in one place, from the board. One opens in the form right here. */
  /** Story S2 (ADR-0058, ADR-0059): the Sharing page. */
  function renderSharing(now: Date): void {
    histModel = undefined;
    const repo = state.sharing?.repo;
    const joining = shareFrom(`?share=${encodeURIComponent(readKey(JOINING_KEY) ?? "")}`);
    const asking = ui.shareAsk !== undefined ? state.items[ui.shareAsk] : undefined;
    root.innerHTML = sharingHtml(state, {
      now,
      status: statusHtml(),
      joined: readKey(JOINED_KEY) !== undefined,
      waiting: sync.waiting === true,
      hasKey: shareKey() !== undefined,
      same: repo !== undefined && sameAddress(location.href, repo),
      keyForm: sync.keyForm,
      setupError: sync.setupError,
      syncing: sync.busy,
      ...(sync.at !== undefined ? { synced: `at ${sync.at.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` } : {}),
      ...(sync.trouble !== undefined ? { trouble: sync.trouble } : {}),
      categories: categoriesOf(state),
      ...(asking !== undefined && asking.shared !== true ? { asking } : {}),
      ...(joining !== undefined ? { joining } : {}),
      message: repo !== undefined ? shareMessage(appBase(), repo) : "",
      canShare: canShareText(),
    });
  }

  function renderSaved(now: Date): void {
    histModel = undefined;
    const dateStr = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    const aboutOf = (p: SavedPost): { name: string; href: string } | undefined => {
      const item = p.itemId !== undefined ? state.items[p.itemId] : undefined;
      if (item !== undefined) return { name: item.name, href: `#item/${encodeURIComponent(item.id)}` };
      if (p.category === undefined) return undefined;
      const name = currentName(state.categories, p.category);
      return { name, href: `#focus/${encodeURIComponent(name)}` };
    };
    const none = `<section class="panel"><p class="empty">No saved posts. <b>Create a post…</b> is on each item's page and in History's gear, and <b>Save for later</b> keeps it here.</p></section>`;
    root.innerHTML = `
      <div class="board">
        <div class="top">
          <h1><a href="#">cycle-in</a></h1>
          <span class="date">${esc(dateStr)} · saved posts</span>
          <nav><a href="#">← board</a></nav>
        </div>
        ${statusHtml()}
        ${publishPanel()}
        ${state.savedPosts.length > 0 ? savedHtml(state.savedPosts, aboutOf) : none}
      </div>`;
  }

  function renderHistory(now: Date): void {
    const cats = categoriesOf(state);
    const model = histWith(historyModel(state, cats, ui.histPeriod, ui.histFocus, now, 1, deriveVisits(seen), ui.histAll === true, ui.histKind, itemHistory(seen, state)));
    histModel = model;
    const dateStr = now.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    root.innerHTML = `
      <div class="board history">
        <div class="top">
          <h1><a href="#">cycle-in</a></h1>
          <span class="date">${esc(dateStr)} · history</span>
          <nav>
            <a href="#">← board</a>
            <button data-action="import">Import backup…</button>
            <input id="import-file" type="file" accept=".json,application/json" hidden />
          </nav>
        </div>
        ${statusHtml()}
        ${historyHtml(model)}
        ${state.sharedCheckins.length > 0 ? `<section class="panel" aria-labelledby="hist-others"><header><h2 id="hist-others">done by others</h2><span class="sub">on items you share; not in your totals</span></header>${othersHtml(state.sharedCheckins, now, (id) => state.items[id]?.name ?? "")}</section>` : ""}
        <footer class="page">
          <span>${String(seen.length)} events in the log</span>
          <a href="#kept">Where your things are kept</a>
          <a href="#private">Demo mode</a>
          <a href="about.html">About</a>
          <span>same event log as the board — an entry's category is what balance weighs; tags are extra lenses</span>
        </footer>
      </div>`;
    // The chart needs the container's rendered width, so it lands post-innerHTML.
    const chart = root.querySelector<HTMLElement>("#hist-chart");
    if (chart) chart.innerHTML = chartSvg(model, chart.clientWidth || 640);
  }

  function showHistTip(col: Element): void {
    const tip = root.querySelector<HTMLElement>("#hist-tip");
    if (!tip || histModel === undefined) return;
    const i = Number(col.getAttribute("data-i"));
    if (!Number.isInteger(i)) return;
    tip.innerHTML = tooltipHtml(histModel, i);
    tip.style.display = "block";
    const wrap = tip.parentElement;
    const ax = Number(col.getAttribute("data-ax"));
    const ay = Number(col.getAttribute("data-ay"));
    let x = ax + 12;
    if (wrap && x + tip.offsetWidth > wrap.clientWidth) x = ax - tip.offsetWidth - 12;
    tip.style.left = `${String(Math.max(0, x))}px`;
    tip.style.top = `${String(Math.max(0, ay - 8))}px`;
  }

  function hideHistTip(): void {
    const tip = root.querySelector<HTMLElement>("#hist-tip");
    if (tip) tip.style.display = "none";
  }

  /** Note which items were actually shown (deduped per item per day by the
   * reducer; we also avoid appending duplicates in the first place). */
  function recordImpressions(selection: SelectionEntry[], now: Date): void {
    const today = dayKey(now);
    const seen = new Set(
      state.impressions
        .filter((i) => i.date === today)
        .map((i) => i.itemId)
    );
    const fresh = selection.filter((e) => !seen.has(e.item.id));
    if (fresh.length === 0) return;
    void (async () => {
      for (const e of fresh) {
        const imp = mkEvent({
          kind: "impression-shown",
          itemId: e.item.id,
          date: today,
        });
        await store.append(imp);
        events.push(imp);
      }
      refold();
    })();
  }

  // ── actions ──────────────────────────────────────────────────────────────

  /** A Done, logging `minutes` to the item's category when given (story T1, ADR-0028): `item-done`,
   * then a `time-logged` marked `via: "done"`, so the Done stays one visit. */
  function markDone(item: ItemState, minutes: number | undefined, message: string, since?: number): void {
    const day = dayKey(new Date());
    closeForms();
    ui.status = message;
    ui.statusError = false;
    void dispatch(
      { kind: "item-done", itemId: item.id, effectiveDate: day },
      ...(minutes !== undefined
        ? [
            {
              kind: "time-logged" as const,
              entryId: newId(),
              category: item.category,
              itemId: item.id,
              effectiveDate: day,
              minutes,
              via: "done" as const,
              ...(item.subCategory !== undefined ? { subCategory: item.subCategory } : {}),
            },
          ]
        : [])
    ).then((written) => {
      ui.undo = {
        kind: "done",
        status: message,
        label: `Undo: put back ${item.name}`,
        ids: written.map((e) => e.id),
        itemId: item.id,
        day,
        ...(minutes !== undefined ? { minutes } : {}),
        ...timeIn(written),
        ...(since !== undefined ? { since } : {}),
      };
      floatStatus();
      // The status line can be off screen on a phone: say it on the button too, for a moment.
      ui.doneFlash = item.id;
      window.setTimeout(() => {
        if (ui.doneFlash !== item.id) return;
        delete ui.doneFlash;
        // Only the button's words change: drawing the whole page again would wipe a form opened and
        // typed into since the Done.
        for (const b of root.querySelectorAll<HTMLElement>('[data-action="done"]')) {
          if (b.dataset["item"] === item.id) b.textContent = "Done";
        }
      }, DONE_FLASH_MS);
      render();
    });
  }

  const timeIn = (written: readonly CycleEvent[]): { timeId?: string } => {
    const t = written.find((e) => e.kind === "time-logged");
    return t !== undefined ? { timeId: t.id } : {};
  };

  let floatTimer: number | undefined;
  /** The line after a Done stays at the foot of the screen for a while, then goes back to its place. */
  function floatStatus(): void {
    ui.floats = true;
    window.clearTimeout(floatTimer);
    floatTimer = window.setTimeout(() => {
      if (ui.doneTime !== undefined || root.querySelector(".floats")?.contains(document.activeElement) === true) return;
      delete ui.floats;
      root.querySelector(".floats")?.classList.remove("floats");
    }, FLOAT_MS);
  }

  /** ADR-0066: how long the last Done took, chosen after it. Its time is taken back and logged again, so
   * the item's log shows one Done with the time chosen, not a correction. */
  function changeDoneTime(minutes: number): void {
    const u = ui.undo;
    const item = u?.kind === "done" ? state.items[u.itemId] : undefined;
    if (u?.kind !== "done" || item === undefined || !Number.isInteger(minutes) || minutes < 0 || minutes > MAX_DONE_MINUTES) return;
    delete ui.doneTime;
    const status = minutes > 0 ? `marked "${item.name}" done · ${fmtMin(minutes)} to ${item.category}` : `marked "${item.name}" done, no time logged`;
    ui.status = status;
    ui.statusError = false;
    void dispatch(
      ...(u.timeId !== undefined ? [{ kind: "event-retracted" as const, targetEventId: u.timeId }] : []),
      ...(minutes > 0
        ? [{ kind: "time-logged" as const, entryId: newId(), category: item.category, itemId: item.id, effectiveDate: u.day, minutes, via: "done" as const, ...(item.subCategory !== undefined ? { subCategory: item.subCategory } : {}) }]
        : [])
    ).then((written) => {
      const was = u.timeId;
      const rest = { kind: u.kind, label: u.label, itemId: u.itemId, day: u.day, ...(u.since !== undefined ? { since: u.since } : {}) };
      const t = timeIn(written);
      ui.undo = { ...rest, status, ids: [...u.ids.filter((id) => id !== was), ...(t.timeId !== undefined ? [t.timeId] : [])], ...t, ...(minutes > 0 ? { minutes } : {}) };
      floatStatus();
      render();
      root.querySelector<HTMLElement>('[data-action="done-time"]')?.focus();
    });
  }

  /** Story T3 (ADR-0030): take back the last Done: retract exactly what it wrote. */
  function undoLast(): void {
    const u = ui.undo;
    if (u === undefined || u.status !== ui.status) return;
    delete ui.undo;
    if (u.kind === "remove") {
      // Story T2 (ADR-0029): a remove is undone by putting the entry back.
      ui.status = `put back ${u.what}`;
      ui.statusError = false;
      void dispatch({ kind: "log-corrected", targetEntryId: u.entryId, patch: { removed: false } });
      return;
    }
    const name = state.items[u.itemId]?.name ?? "item";
    const cat = state.items[u.itemId]?.category;
    ui.status =
      u.minutes !== undefined && cat !== undefined
        ? `put back "${name}" · ${fmtMin(u.minutes)} taken back from ${cat}`
        : `put back "${name}"`;
    ui.statusError = false;
    void dispatch(...undoDone(u.ids));
  }

  function closeForms(): void {
    delete ui.openItem;
    delete ui.logItem;
    delete ui.cadenceItem;
    delete ui.categoryItem;
    delete ui.howtoItem;
    delete ui.shareAsk;
    delete ui.checkinItem;
    delete ui.loopForm;
    delete ui.logPanelCat;
    delete ui.doneTime;
    delete ui.editEntry;
    delete ui.histEdit;
    delete ui.publishAsk;
    delete ui.histPosting;
    delete ui.postDetail;
    // Story W13: a post with something in it stays; only Cancel or Discard closes it.
    keepPublishForm();
    if (ui.publish !== undefined && !touched(ui.publish)) dropPublish();
    ui.addOpen = false;
  }

  function tomorrow(now: Date): string {
    const d = fromDayKey(dayKey(now));
    d.setDate(d.getDate() + 1);
    return dayKey(d);
  }

  async function loadVideoConfig(file: File): Promise<void> {
    try {
      const show = parseBvConfig(await file.text());
      ui.picker = initPicker(show);
      say(`loaded "${show.title}" — choose which nodes are steps`);
    } catch (err) {
      delete ui.picker;
      say(
        `couldn't read that config: ${err instanceof Error ? err.message : String(err)}`,
        true
      );
    }
  }

  /** Story W15: the backup files chosen on the welcome. The data goes in first; once it's in, the
   * welcome has done its job. With only photos, or a file that won't import, it stays. */
  async function importOnWelcome(files: readonly File[]): Promise<void> {
    ui.quickError = "";
    const photos: File[] = [];
    let got = false;
    let failed = "";
    for (const f of files) {
      if (formatOf(asJson(await f.text())) === PHOTOS_FORMAT) photos.push(f);
      else if (await doImport(f)) got = true;
      else failed = files.length > 1 ? `${f.name}: ${ui.status}` : ui.status;
    }
    if (got) {
      markQuickstartSeen();
      delete ui.quick;
      ui.status = failed !== "" ? failed : photos.length > 0 ? ui.status : `${ui.status}. If you have a photos file too, choose Import backup… again.`;
      ui.statusError = failed !== "";
    } else if (failed !== "") {
      ui.quickError = failed;
      ui.status = "";
      ui.statusError = false;
    }
    render();
    for (const f of photos) backdrop?.importPhotos(await f.text());
  }

  /** Whether it went in; the status line says what happened. */
  async function doImport(file: File): Promise<boolean> {
    try {
      const text = await file.text();
      // Story M4: photos have a file of their own; the one Import button takes either.
      if (formatOf(asJson(text)) === PHOTOS_FORMAT) {
        if (backdrop === undefined) {
          say("This copy of cycle-in can't show photos, so it can't import them.", true);
          return false;
        }
        say("");
        backdrop.importPhotos(text);
        return true;
      }
      const incoming = parseBundle(text);
      const known = new Set(events.map((e) => e.id));
      const wasEmpty = changeCount(events) === 0;
      let added = 0;
      for (const e of incoming) {
        if (known.has(e.id)) continue;
        await store.append(e);
        events.push(e);
        added++;
      }
      refold();
      if (wasEmpty && backup === undefined && added > 0) {
        // Story W15: everything here just came from a backup, so there's nothing to ask about yet.
        backupPending = { notNow: dayKey(new Date()), restored: changeCount(events) };
        writeKey(BACKUP_PENDING_KEY, JSON.stringify(backupPending));
      }
      tidyPostPhotos();
      say(`imported ${String(added)} new of ${String(incoming.length)} in the backup`);
      return true;
    } catch (err) {
      say(
        `import failed: ${err instanceof Error ? err.message : String(err)}`,
        true
      );
      return false;
    }
  }

  // UAT #17: the arrow keys move the QuickStart's subject, as they do in Background….
  root.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement) || t.dataset["bg"] !== "pick" || t.closest(".quickstart") === null) return;
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    void backdrop?.nudgeSubject(e.key).then(refocusPick);
  });

  root.addEventListener("click", (e) => {
    // cast (any-registry): listener on the app root: every target inside it is an element (text
    // nodes don't receive clicks as targets); `closest` then null-checks the match.
    const el = e.target as HTMLElement;
    // More closes once something in it is chosen, or on a tap anywhere else.
    const more = root.querySelector<HTMLDetailsElement>(".more-menu[open]");
    if (more !== null && el.closest(".more-menu > summary") === null) more.open = false;
    // Story O15: back to wherever the page was opened from; opened straight from a link, the board.
    if (el.closest("[data-kept-back]") !== null && keptFrom !== undefined) {
      e.preventDefault();
      history.back();
      return;
    }
    // UAT #17: the QuickStart's subject picker; a tap on the photo is where its subject is.
    const pick = el.closest<HTMLElement>('.quickstart [data-bg="pick"]');
    if (pick !== null && e instanceof MouseEvent && e.detail > 0) {
      const img = pick.querySelector("img");
      if (img !== null) {
        const r = img.getBoundingClientRect();
        void backdrop?.pickSubject(subjectAt(e.clientX - r.left, e.clientY - r.top, r)).then(refocusPick);
      }
      return;
    }
    const target = el.closest<HTMLElement>("[data-action]");
    if (!target) {
      // A History row for an item: a tap anywhere on it, other than its own links and buttons,
      // opens the item, as its name does.
      // Story W12: while choosing what to post about, a tap anywhere on the row is its Create post….
      const choose = el.closest("a, button, input, select, label") === null ? el.closest("tr[data-post-row]") : null;
      if (choose !== null) {
        choose.querySelector<HTMLElement>('[data-action="publish-open"]')?.click();
        return;
      }
      // Story W10: a saved post opens from anywhere on its row, other than its own links.
      const savedRow = el.closest<HTMLElement>("[data-saved-row]");
      if (savedRow !== null && el.closest("a") === null) {
        savedRow.querySelector<HTMLElement>('[data-action="saved-open"]')?.click();
        return;
      }
      // A category's part of Today's balance opens its focus page, as its name below the bar does.
      const href = el.closest<HTMLElement>("[data-row-href]")?.dataset["rowHref"];
      if (href !== undefined && el.closest("a, button, input, select, label") === null) location.hash = href;
      return;
    }
    const action = target.dataset["action"] ?? "";
    // Story M1: the photo behind the app lives outside #app, in its own module.
    if (action === "open-background" || action === "peek" || action === "next-photo") {
      if (action === "peek") backdrop?.peek();
      else if (action === "next-photo") backdrop?.next();
      else backdrop?.open(target.dataset["to"] === "photos");
      return;
    }
    const itemId = target.dataset["item"];
    const cat = target.dataset["cat"];
    const now = new Date();
    const nameOf = (id: string | undefined): string =>
      (id !== undefined ? state.items[id]?.name : undefined) ?? "that";
    /** Every verb reports what it did. The status line is shared and sticky, so
     * a verb that says nothing would leave the *previous* message standing —
     * which reads as confirmation of the wrong action. */
    const run = (input: EventInput, message: string): void => {
      closeForms();
      ui.status = message;
      ui.statusError = false;
      void dispatch(input); // dispatch re-renders, picking up the status above
    };
    /** Walking steps is a repeated action — keep the expanded verb row open so
     * advancing several steps from the board doesn't mean re-opening ⋯ each
     * time. (The detail view's steps panel is always visible, so this is a
     * no-op there.) */
    const runKeepingVerbs = (input: EventInput, message: string): void => {
      const open = ui.openItem;
      closeForms();
      if (open !== undefined) ui.openItem = open;
      ui.status = message;
      ui.statusError = false;
      void dispatch(input);
    };

    switch (action) {
      case "undo":
        undoLast();
        break;
      case "edit-entry": {
        const entryId = target.dataset["entry"];
        if (entryId === undefined) break;
        closeForms();
        ui.editEntry = entryId;
        render();
        root.querySelector<HTMLInputElement>('form[data-form="edit-entry"] input[name="minutes"]')?.focus();
        break;
      }
      case "remove-entry": {
        const entry = state.logEntries.find((l) => l.id === target.dataset["entry"]);
        if (entry === undefined) break;
        const what = entryWhat(entry);
        closeForms();
        ui.status = `removed ${what}`;
        ui.statusError = false;
        ui.undo = { kind: "remove", status: ui.status, label: `Undo: put back ${what}`, entryId: entry.id, what };
        void dispatch({ kind: "log-corrected", targetEntryId: entry.id, patch: { removed: true } });
        break;
      }
      // Story T5 (ADR-0047): remove a Done from History, after the fact, from the Entries gear.
      case "hist-menu":
        ui.histMenu = ui.histMenu !== true;
        render();
        break;
      // ADR-0070: Fix entries… shows Edit… on each time and Done row, on any of the three lists.
      case "hist-fixing":
        delete ui.histMenu;
        delete ui.histPosting;
        ui.histFixing = ui.histFixing !== true;
        if (!ui.histFixing) {
          delete ui.histEdit;
          delete ui.removeDoneAsk;
        }
        render();
        root.querySelector<HTMLElement>(ui.histFixing ? ".removing-note button" : "button.gear")?.focus();
        break;
      case "hist-edit": {
        const row = target.dataset["row"];
        if (row === undefined) break;
        closeForms();
        delete ui.removeDoneAsk;
        ui.histEdit = row;
        render();
        root.querySelector<HTMLElement>('.entry-edit input[name="minutes"], .entry-edit button')?.focus();
        break;
      }
      // Story W12: choose a row to write a post about.
      case "hist-posting":
        delete ui.histMenu;
        delete ui.histFixing;
        delete ui.histEdit;
        delete ui.removeDoneAsk;
        ui.histPosting = ui.histPosting !== true;
        render();
        root.querySelector<HTMLElement>(ui.histPosting ? ".removing-note button" : "button.gear")?.focus();
        break;
      case "hist-posting-off":
        delete ui.histPosting;
        render();
        root.querySelector<HTMLElement>("button.gear")?.focus();
        break;
      case "hist-fixing-off":
        delete ui.histFixing;
        delete ui.histEdit;
        delete ui.removeDoneAsk;
        render();
        root.querySelector<HTMLElement>("button.gear")?.focus();
        break;
      case "remove-done-ask": {
        const ev = target.dataset["event"];
        if (ev !== undefined) ui.removeDoneAsk = ev;
        render();
        root.querySelector<HTMLElement>('[data-action="remove-done-keep"]')?.focus();
        break;
      }
      case "remove-done-keep":
        delete ui.removeDoneAsk;
        render();
        break;
      case "remove-done": {
        const row = itemHistory(seen, state).find((r) => r.eventId === target.dataset["event"]);
        delete ui.removeDoneAsk;
        delete ui.histEdit;
        if (row === undefined || row.change.kind !== "done") {
          render();
          break;
        }
        const minutes = row.change.minutes;
        ui.status = `removed "${row.name}" done on ${fmtDay(row.day)}${minutes !== undefined ? ` · ${fmtMin(minutes)} taken back from ${row.category}` : ""}`;
        ui.statusError = false;
        void dispatch(...undoDone(doneEventIds(row)));
        break;
      }
      case "put-back": {
        const entry = state.removedEntries.find((l) => l.id === target.dataset["entry"]);
        if (entry === undefined) break;
        ui.status = `put back ${entryWhat(entry)}`;
        ui.statusError = false;
        void dispatch({ kind: "log-corrected", targetEntryId: entry.id, patch: { removed: false } });
        break;
      }
      case "hist-kind": {
        const k = target.dataset["k"];
        if (k === "all" || k === "time" || k === "items") {
          ui.histKind = k;
          delete ui.histAll;
          render();
        }
        break;
      }
      case "hist-all":
        ui.histAll = true;
        render();
        break;
      case "done": {
        // Story T1 (ADR-0028, ADR-0045): a plain Done ends an open Start, logging the time since it;
        // otherwise it logs the default minutes, unless some are logged already today.
        const it = itemId !== undefined ? state.items[itemId] : undefined;
        if (it === undefined) break;
        const since = sinceStartMinutes(seen, it.id, now, DEFAULT_CONFIG.sinceStartCapMinutes);
        const minutes = plainDoneMinutes(state.logEntries, it.id, dayKey(now), DEFAULT_CONFIG.doneMinutes, since);
        const already = minutesLogged(state.logEntries, it.id, dayKey(now));
        markDone(
          it,
          minutes,
          since !== undefined
            ? `marked "${it.name}" done · ${fmtMin(since)} since Start to ${it.category}`
            : minutes !== undefined
              ? `marked "${it.name}" done · ${fmtMin(minutes)} to ${it.category}`
              : already > 0
                ? `marked "${it.name}" done · ${fmtMin(already)} already logged today`
                : `marked "${it.name}" done`,
          since
        );
        break;
      }
      case "done-time":
        if (ui.doneTime === undefined) ui.doneTime = { other: false };
        else delete ui.doneTime;
        ui.floats = true;
        render();
        root.querySelector<HTMLElement>(".done-time button")?.focus();
        break;
      case "done-with":
        changeDoneTime(Number(target.dataset["minutes"]));
        break;
      case "done-other":
        ui.doneTime = { other: true };
        render();
        root.querySelector<HTMLElement>(".done-time input")?.focus();
        break;
      case "show-time": {
        const h = root.querySelector<HTMLElement>("#your-time");
        h?.scrollIntoView({ block: "start" });
        h?.focus({ preventScroll: true });
        break;
      }
      case "time-period": {
        const p = TIME_PERIODS.find(([x]) => x === target.dataset["period"]);
        if (p !== undefined) ui.timePeriod = p[0];
        render();
        root.querySelector<HTMLElement>(`[data-action="time-period"][data-period="${p?.[0] ?? "day"}"]`)?.focus();
        break;
      }
      case "show-all":
        ui.showAll = true;
        render();
        break;
      case "start": {
        if (itemId === undefined) break;
        // Story C2: a time-option that loops a step opens it, already looping, in a new tab. Opened
        // here, inside the click, so the browser doesn't treat it as a pop-up.
        const it = state.items[itemId];
        const link = it !== undefined ? startLink(it) : undefined;
        if (link !== undefined) window.open(link, "_blank", "noopener,noreferrer");
        const step = it?.bvSource?.steps.find((s) => s.nodeId === it.loop?.nodeId);
        run(
          { kind: "item-started", itemId },
          link !== undefined && step !== undefined
            ? `started "${nameOf(itemId)}" — ${step.title} is looping in a new tab`
            : `started "${nameOf(itemId)}" — mark it done when you finish`
        );
        break;
      }
      case "hold":
        if (itemId !== undefined)
          run(
            { kind: "item-held", itemId },
            `holding "${nameOf(itemId)}" on the list until you release it`
          );
        break;
      case "release":
        if (itemId !== undefined)
          run(
            { kind: "item-released", itemId },
            `released "${nameOf(itemId)}" — back on its normal cadence`
          );
        break;
      case "dismiss":
        if (itemId !== undefined)
          run(
            { kind: "dismissed-today", itemId, date: dayKey(now) },
            `"${nameOf(itemId)}" is off today's list — back tomorrow`
          );
        break;
      case "bump":
        if (itemId !== undefined)
          run(
            { kind: "priority-bumped", itemId, forDate: tomorrow(now) },
            `"${nameOf(itemId)}" is bumped up for tomorrow`
          );
        break;
      case "archive":
        if (itemId !== undefined)
          run(
            { kind: "item-archived", itemId },
            `archived "${nameOf(itemId)}" — its logged time is kept`
          );
        break;
      case "advance": {
        if (itemId === undefined) break;
        const it = state.items[itemId];
        const p = it !== undefined ? stepProgress(it) : undefined;
        // `index` is the *current* step (-1 before the first advance), so the
        // step being moved to displays as `index + 2`.
        if (p?.next !== undefined)
          runKeepingVerbs(
            { kind: "bv-node-advanced", itemId, nodeId: p.next.nodeId },
            `now on step ${String(p.index + 2)}/${String(p.total)} — ${p.next.title}`
          );
        break;
      }
      case "set-step": {
        const node = target.dataset["node"];
        if (itemId === undefined || node === undefined) break;
        const it = state.items[itemId];
        const at =
          it !== undefined
            ? (stepProgress(it)?.steps.findIndex((s) => s.nodeId === node) ?? -1)
            : -1;
        runKeepingVerbs(
          { kind: "bv-node-advanced", itemId, nodeId: node },
          at >= 0 ? `jumped to step ${String(at + 1)}` : "moved to that step"
        );
        break;
      }
      case "unarchive":
        if (itemId !== undefined)
          run(
            { kind: "item-unarchived", itemId },
            `unarchived "${nameOf(itemId)}" — it's back in rotation`
          );
        break;
      case "toggle-verbs": {
        const open = ui.openItem === itemId;
        closeForms();
        if (!open && itemId !== undefined) ui.openItem = itemId;
        render();
        break;
      }
      case "open-log":
        closeForms();
        if (itemId !== undefined) ui.logItem = itemId;
        render();
        break;
      case "open-cadence":
        closeForms();
        if (itemId !== undefined) ui.cadenceItem = itemId;
        render();
        break;
      case "open-category":
        closeForms();
        if (itemId !== undefined) ui.categoryItem = itemId;
        render();
        root.querySelector<HTMLInputElement>('form[data-form="category"] input[name="cat"]:checked, form[data-form="category"] input[name="category"]')?.focus();
        break;
      case "open-howto":
        closeForms();
        if (itemId !== undefined) ui.howtoItem = itemId;
        render();
        root.querySelector<HTMLTextAreaElement>('form[data-form="howto"] textarea')?.focus();
        break;
      case "share-ask-cancel":
        delete ui.shareAsk;
        render();
        break;
      case "open-loop": {
        const node = target.dataset["node"];
        closeForms();
        if (itemId !== undefined && node !== undefined) ui.loopForm = { itemId, nodeId: node };
        render();
        break;
      }
      case "clear-loop":
        if (itemId !== undefined)
          run({ kind: "loop-step-cleared", itemId }, `"${nameOf(itemId)}" no longer opens a loop`);
        break;
      case "open-checkin":
        closeForms();
        if (itemId !== undefined) ui.checkinItem = itemId;
        render();
        root.querySelector<HTMLInputElement>('form[data-form="checkin"] input[name="minutes"]')?.focus();
        break;
      case "open-panel-log":
        closeForms();
        if (cat !== undefined) ui.logPanelCat = cat;
        render();
        break;
      case "open-add":
        closeForms();
        ui.addOpen = true;
        render();
        root.querySelector<HTMLInputElement>('form[data-form="add"] [name="name"]')?.focus();
        break;
      case "open-quickstart":
        closeForms();
        ui.quick = firstStep();
        ui.quickError = "";
        ui.bgSearch = SEARCH_START;
        delete ui.quickBackup;
        render();
        break;
      case "qs": {
        const verb = target.dataset["qs"] ?? "";
        const [head, arg] = verb.split(":");
        if (verb === "quick-starts") {
          // Story O8: from the welcome straight to the list, even if the card was put away.
          ui.whatNextOpen = true;
          answer({ type: "skip" }, "");
          root.querySelector<HTMLElement>(".what-next button")?.focus();
        } else if (verb === "skip" && ui.quick?.step === "bg-subject") {
          // UAT #17: Skip puts the subject back in the centre, as the photo came.
          void (backdrop?.pickSubject(CENTRE) ?? Promise.resolve()).then(() => {
            answer({ type: "skip" }, "");
          });
        } else if (verb === "finish") {
          delete ui.quick;
          delete ui.quickBackup;
          render();
        } else if (verb === "backup-later") {
          // Story O7: Not now, from the walkthrough's last step; K1 asks again on the board tomorrow.
          backupPending = { ...backupPending, notNow: dayKey(now) };
          writeKey(BACKUP_PENDING_KEY, JSON.stringify(backupPending));
          answer({ type: "skip" }, "");
        } else if (verb === "enough") {
          // Story O7: ask for a backup plan when something was added and none is chosen.
          const a = ui.quick?.answers;
          answer({ type: "enough", askBackup: a !== undefined && a.added.length > 0 && backup === undefined }, "");
        } else if (verb === "another" || verb === "is-video") answer({ type: verb }, "");
        else if (verb === "whole") answer({ type: "range" }, "");
        else if (head === "bg" && (arg === "example" || arg === "search")) answer({ type: "background", how: arg }, "");
        else if (verb === "subject-done") answer({ type: "bg-subject-done" }, "");
        else if (head === "example" && arg !== undefined) {
          const ex = exampleByKey(arg);
          if (ex !== undefined) void addBackground("example", (b) => b.addExample(ex, import.meta.env.BASE_URL));
        } else if (head === "hit" && arg !== undefined) {
          const hit = ui.bgSearch.hits[Number(arg)];
          if (hit !== undefined) void addBackground("search", (b) => b.addHit(hit));
        }
        else if (verb === "walk" || verb === "skip" || verb === "back" || verb === "close") {
          answer({ type: verb }, "");
        }
        break;
      }
      case "close-forms":
        closeForms();
        render();
        break;
      case "demo-on":
      case "demo-off": {
        if (setDemo(action === "demo-on")) {
          // Loaded again, so nothing said or open from before is left on the screen or in memory.
          history.replaceState(null, "", location.pathname);
          location.reload();
        } else say("This browser won't keep settings, so demo mode can't be changed here.", true);
        break;
      }
      case "mark-item":
      case "mark-category": {
        if (demo || !(target instanceof HTMLInputElement)) break;
        const on = target.checked;
        const id = target.dataset["item"];
        const cat = target.dataset["cat"];
        const name = cat ?? (id !== undefined ? state.items[id]?.name : undefined);
        if (name === undefined) break;
        ui.status = on ? `${name} is private now` : `${name} isn't private any more, so demo mode shows it`;
        ui.statusError = false;
        void dispatch(cat !== undefined ? { kind: "category-private", category: cat, private: on } : { kind: "item-private", itemId: id ?? "", private: on }).then(() => {
          [...root.querySelectorAll<HTMLElement>(".mark input")].find((b) => b.dataset["cat"] === cat && b.dataset["item"] === id)?.focus();
        });
        break;
      }
      case "backup-now":
        if (backup === undefined) {
          ui.backupPlanOpen = true;
          render();
        } else void doBackup(backup);
        break;
      case "moved-backup":
        void doBackup(backup ?? { how: "email", plan: "daily" });
        break;
      case "moved-clear":
        ui.movedAsking = true;
        render();
        root.querySelector<HTMLElement>('[data-action="moved-clear-no"]')?.focus();
        break;
      case "moved-clear-no":
        delete ui.movedAsking;
        render();
        root.querySelector<HTMLElement>('[data-action="moved-clear"]')?.focus();
        break;
      case "moved-clear-yes":
        void clearMoved();
        break;
      case "backup-plan":
        ui.backupPlanOpen = true;
        render();
        break;
      case "backup-cancel":
        ui.backupPlanOpen = false;
        render();
        break;
      case "publish-open": {
        const item = itemId !== undefined ? state.items[itemId] : undefined;
        const category = target.dataset["cat"];
        const about = item !== undefined ? { item } : category !== undefined ? { category } : undefined;
        if (about === undefined) break;
        closeForms();
        openPublish(about, target.dataset["entry"], target.dataset["row"]);
        break;
      }
      case "publish-continue": {
        const p = ui.publish;
        if (p === undefined) break;
        const ask = ui.publishAsk;
        delete ui.publishAsk;
        delete p.row;
        delete p.atTop;
        p.place = location.hash;
        if (ask === undefined) p.atTop = true;
        else if (ask.row !== undefined) p.row = ask.row;
        render();
        root.querySelector<HTMLElement>(".publish input, .publish button.primary")?.focus({ preventScroll: true });
        break;
      }
      case "publish-replace": {
        const ask = ui.publishAsk;
        if (ask === undefined) break;
        dropPublish();
        openAsked(ask);
        break;
      }
      case "publish-keep":
        void keepPost();
        break;
      case "publish-keep-replace": {
        const ask = ui.publishAsk;
        if (ask === undefined) break;
        void keepPost().then((ok) => {
          if (ok) openAsked(ask);
        });
        break;
      }
      case "saved-open": {
        const s = state.savedPosts.find((x) => x.id === target.dataset["post"]);
        if (s === undefined) break;
        closeForms();
        void openSaved(s);
        break;
      }
      case "publish-delete-ask":
      case "publish-delete-keep":
        if (ui.publish === undefined) break;
        ui.publish.askDelete = action === "publish-delete-ask";
        render();
        root.querySelector<HTMLElement>(`.publish [data-action="${action === "publish-delete-ask" ? "publish-delete-keep" : "publish-delete-ask"}"]`)?.focus({ preventScroll: true });
        break;
      case "publish-delete": {
        const postId = ui.publish?.postId;
        if (postId === undefined) break;
        dropPublish();
        ui.status = "Deleted. Its words stay in the log and in your backups.";
        ui.statusError = false;
        void dispatch({ kind: "post-deleted", postId }).then(tidyPostPhotos);
        break;
      }
      case "publish-ask-cancel":
        delete ui.publishAsk;
        delete ui.histPosting;
        render();
        break;
      case "publish-cancel":
        {
          const saved = ui.publish?.postId !== undefined;
          dropPublish();
          say(saved ? "Closed. The saved post is as you last saved it." : "Nothing published.");
        }
        break;
      case "publish-photo-remove": {
        const p = ui.publish;
        const n = Number(target.dataset["n"]);
        if (p === undefined || !Number.isInteger(n)) break;
        keepPublishForm();
        const [gone] = p.photos.splice(n, 1);
        if (gone !== undefined) {
          if (gone.url !== "") URL.revokeObjectURL(gone.url);
          removePostPhotos(unsavedPhotos([gone.id]));
        }
        render();
        break;
      }
      case "publish-save-all":
        for (const a of root.querySelectorAll<HTMLAnchorElement>(".pub-files a[download]")) a.click();
        break;
      case "publish-share": {
        const v = ui.publish?.preview;
        if (ui.publish === undefined || v === undefined) break;
        void shareFiles(postFiles(v.markdown, ui.publish.photos)).then((sent) => {
          if (sent === "cancelled" || ui.publish?.preview !== v) return;
          v.share = sent === "shared" ? "shared" : "failed";
          render();
          root.querySelector<HTMLElement>(sent === "shared" ? '.pub-steps [data-action="publish-opened"]' : '[data-action="publish-save-all"]')?.focus();
        });
        break;
      }
      case "publish-edit":
        if (ui.publish !== undefined) {
          dropFiles(ui.publish);
          ui.publish = { ...ui.publish, stage: "edit", error: "" };
          render();
        }
        break;
      case "publish-opened":
        // The link opens GitHub in a new tab; nothing is recorded until "I've committed it", which is
        // now the next thing to press. Drawn after the click, so the link still opens.
        if (ui.publish !== undefined && ui.publish.opened !== true) {
          ui.publish = { ...ui.publish, opened: true };
          setTimeout(render, 0);
        }
        break;
      case "publish-copy": {
        const v = ui.publish?.preview;
        if (v === undefined) break;
        void navigator.clipboard.writeText(v.markdown).then(
          () => {
            say("Copied. Paste it into GitHub's editor, then commit.");
          },
          () => {
            say("Couldn't copy here. Open “The file” above and copy it from there.", true);
          }
        );
        break;
      }
      case "publish-done": {
        const p = ui.publish;
        const v = p?.preview;
        const site = publishEntry(p)?.site;
        if (p === undefined || v === undefined || site === undefined) break;
        recordPublished(p, v, `Recorded. Your post will be at ${postUrl(site, v.dir)} in a minute or two.`);
        break;
      }
      case "post-detail": {
        const dir = target.dataset["dir"];
        const p = dir !== undefined ? state.posts.find((x) => x.dir === dir) : undefined;
        if (dir === undefined || p === undefined) break;
        ui.postDetail = { dir, asked: 0, build: p.commit !== undefined ? "looking" : "unknown" };
        render();
        const panel = root.querySelector<HTMLElement>(".post-detail");
        panel?.scrollIntoView({ block: "nearest" });
        panel?.querySelector<HTMLElement>('[data-action="post-detail-close"]')?.focus();
        followBuild(dir);
        break;
      }
      case "post-detail-close":
        delete ui.postDetail;
        render();
        break;
      case "publish-commit":
        void publishWithKey();
        break;
      case "arrange-open":
        if (target.dataset["cat"] !== undefined) ui.arrangeCat = target.dataset["cat"];
        delete ui.shareCat;
        delete ui.handCat;
        render();
        root.querySelector<HTMLElement>('form[data-form="arrange"] [name="name"]')?.focus();
        break;
      case "research-open":
        if (target.dataset["cat"] !== undefined) openResearch(target.dataset["cat"]);
        break;
      case "research-close":
        delete ui.researchCat;
        delete ui.researchError;
        render();
        root.querySelector<HTMLElement>('[data-action="research-open"]')?.focus();
        break;
      case "arrange-close":
        delete ui.arrangeCat;
    delete ui.researchCat;
    delete ui.researchError;
        render();
        root.querySelector<HTMLElement>('[data-action="arrange-open"]')?.focus();
        break;
      case "hand-open":
        if (target.dataset["cat"] !== undefined) ui.handCat = target.dataset["cat"];
        delete ui.shareCat;
        render();
        root.querySelector<HTMLElement>('[data-action^="hand-"]')?.focus();
        break;
      case "proposed-change":
      case "proposed-cancel": {
        const p = offered();
        if (p === undefined || itemId === undefined) break;
        const open = action === "proposed-change";
        offer(changing(p, open ? itemId : undefined), open ? 'form[data-form="proposed"] [name="name"]' : `[data-action="proposed-change"][data-item="${CSS.escape(itemId)}"]`);
        break;
      }
      case "hand-close":
        delete ui.handCat;
        render();
        root.querySelector<HTMLElement>('[data-action="hand-open"]')?.focus();
        break;
      case "hand-send":
      case "hand-copy":
      case "sharing-send":
      case "sharing-copy": {
        const repo = state.sharing?.repo;
        const cat = target.dataset["cat"];
        const hand = action.startsWith("hand-");
        const text = hand ? (cat !== undefined ? handoverMessage(appBase(), listOf(cat, Object.values(state.items))) : undefined) : repo !== undefined ? shareMessage(appBase(), repo) : undefined;
        if (text === undefined) break;
        if (action.endsWith("-send"))
          void shareText({ title: hand ? "A list for you" : "Sharing in cycle-in", text }).then((r) => {
            if (r === "shared") say("Message shared.");
            else if (r !== "cancelled") say("Couldn't open Share here. Use Copy the message instead.", true);
          });
        else
          void copyText(text).then((ok) => {
            if (ok) say("Message copied. Paste it into an email or a text.");
            else say("Couldn't copy here. Select the message and copy it.", true);
          });
        break;
      }
      case "category-share-ask":
        if (target.dataset["cat"] !== undefined) ui.shareCat = target.dataset["cat"];
        delete ui.handCat;
        render();
        root.querySelector<HTMLElement>('[data-action="category-share"]')?.focus();
        break;
      case "category-share-cancel":
        delete ui.shareCat;
        render();
        root.querySelector<HTMLElement>('[data-action="category-share-ask"]')?.focus();
        break;
      case "category-share": {
        const cat = target.dataset["cat"];
        delete ui.shareCat;
        if (cat === undefined || sharedCategory(cat) !== undefined) break;
        const group = { id: newId(), category: cat };
        ui.status = `${cat} is shared.`;
        ui.statusError = false;
        // All of it now, an item stopped before included; what's added later follows by itself.
        void dispatch({ kind: "category-shared", category: cat, groupId: group.id }, ...itemsIn(cat).filter((i) => i.shared !== true).map((i) => shareInput(i, group)));
        break;
      }
      case "category-unshare": {
        const cat = target.dataset["cat"];
        const group = cat !== undefined ? sharedCategory(cat) : undefined;
        if (cat === undefined || group === undefined) break;
        ui.status = `${cat} isn't shared any more, nor its items. What was already sent stays with them.`;
        ui.statusError = false;
        void dispatch(
          { kind: "category-unshared", groupId: group.id },
          ...Object.values(state.items).filter((i) => i.category === cat && i.shared === true).map((i) => ({ kind: "item-unshared" as const, itemId: i.id }))
        );
        break;
      }
      case "group-no": {
        const id = target.dataset["group"];
        const no = state.sharedOffers.filter((o) => o.group?.id === id && (o.have === true) === (target.dataset["have"] === "yes"));
        void dispatch(...no.map((o) => ({ kind: "share-declined" as const, itemId: o.itemId })));
        break;
      }
      case "share-start": {
        const it = itemId !== undefined ? state.items[itemId] : undefined;
        if (it !== undefined) shareItem(it);
        break;
      }
      case "share-sync":
        void syncNow();
        break;
      case "share-stop":
        if (itemId === undefined) break;
        ui.status = `${state.items[itemId]?.name ?? "It"} isn't shared any more. What was already sent stays with them.`;
        ui.statusError = false;
        void dispatch({ kind: "item-unshared", itemId });
        break;
      case "share-no":
        if (itemId !== undefined) void dispatch({ kind: "share-declined", itemId });
        break;
      case "sharekey-forget":
      case "sharing-off": {
        const repo = state.sharing?.repo;
        if (repo === undefined) break;
        window.clearTimeout(sync.timer);
        siteKeys = withKey(siteKeys, repo);
        if (siteKeys.length > 0) writeKey(SITE_KEY, JSON.stringify(siteKeys));
        else dropKey(SITE_KEY);
        delete sync.trouble;
        delete sync.waiting;
        delete sync.sent;
        syncSeen.clear();
        if (action === "sharing-off") {
          dropKey(JOINING_KEY);
          dropKey(JOINED_KEY);
          void dispatch({ kind: "sharing-set" });
        }
        say("This device's key to the private repo is forgotten. Delete it on GitHub too.");
        break;
      }
      case "key-open":
        ui.keyForm = { error: "", busy: false };
        render();
        root.querySelector<HTMLElement>(".pub-keyform a")?.focus(); // W11: on a post, or O13
        break;
      case "key-cancel":
        delete ui.keyForm;
        render();
        root.querySelector<HTMLElement>('[data-action="key-open"]')?.focus();
        break;
      case "key-forget":
        {
          const site = workingEntry()?.site;
          if (site !== undefined) siteKeys = withKey(siteKeys, site);
          if (siteKeys.length > 0) writeKey(SITE_KEY, JSON.stringify(siteKeys));
          else dropKey(SITE_KEY);
        }
        if (ui.publish !== undefined) ui.publish.error = ""; // what was said about the key no longer applies
        say("This device's key is forgotten. Delete it on GitHub too, if you won't use it elsewhere.");
        break;
      case "whatnext-show":
        closeForms();
        ui.whatNextOpen = true;
        render();
        root.querySelector<HTMLElement>(".what-next h2")?.scrollIntoView({ block: "nearest" });
        break;
      case "whatnext-close":
        ui.whatNextOpen = false;
        render();
        break;
      case "whatnext-dismiss":
        saveWhatNext({ ...whatNextSettings, dismissed: true });
        say("Put away. What next? is always at the top.");
        break;
      case "whatnext-publish": {
        // Story O13: open W2's publish form on the chosen item's page. Done is the post in the log.
        const item = itemId !== undefined ? state.items[itemId] : undefined;
        if (item === undefined || ui.guide?.id !== "post") break;
        delete ui.guide;
        closeForms();
        location.hash = `#item/${encodeURIComponent(item.id)}`;
        openPublish({ item }, undefined, undefined);
        break;
      }
      case "invite-share":
      case "invite-copy": {
        // Story W18: the message to a partner, by the phone's Share or the clipboard.
        const site = guideEntry()?.site;
        if (site === undefined) break;
        const text = inviteMessage(new URL(import.meta.env.BASE_URL, location.href).href, site);
        // Said on the card, which has no status line of its own.
        const tell = (note: string, error = false): void => {
          const g = ui.guide;
          if (g === undefined) return;
          ui.guide = error ? { ...g, error: note, note: "" } : { ...g, error: "", note };
          render();
        };
        if (action === "invite-share") {
          void shareText({ title: "Our shared site", text }).then((r) => {
            if (r === "shared") tell("Message shared.");
            else if (r !== "cancelled") tell("Couldn't open Share here. Use Copy the message instead.", true);
          });
        } else {
          void copyText(text).then((ok) => {
            if (ok) tell("Message copied. Paste it into an email or a text to your partner.");
            else tell("Couldn't copy here. Select the message and copy it.", true);
          });
        }
        break;
      }
      case "whatnext-start": {
        const id = QUICK_STARTS.find((q) => q.id === target.dataset["qsid"])?.id;
        if (id !== undefined) startQuickStart(id);
        break;
      }
      case "guide": {
        const d = ui.guide;
        const step = target.dataset["step"];
        if (d === undefined) break;
        delete d.note; // W18: what was just said belongs to the step it was said on
        const what = d.id === "site" ? "Your public site" : d.id === "post" ? "Your first post" : "Another device";
        if (step !== "backup" && step !== "photos") delete ui.keyForm; // W11: a key half added isn't kept
        if (step === "close") {
          delete ui.guide;
          say(`${what}: stopped. It's under What next? whenever you want it.`);
        } else if (step === "back") {
          ui.guide = { ...d, at: Math.max(0, d.at - 1), error: "" };
          render();
        } else if (d.id === "site" && step === "invite-to") {
          // W18: back to the message for a site you have, its invitation step.
          ui.guide = { ...d, choose: false, slot: target.dataset["slot"] ?? FIRST_SLOT, at: d.steps.indexOf("invite"), error: "" };
          render();
        } else if (d.id === "site" && (step === "change" || step === "add")) {
          // W20 (ADR-0055): changing a site picks up at naming it; adding one starts from the top.
          const slot = step === "add" ? newSlot(state.sites) : (target.dataset["slot"] ?? FIRST_SLOT);
          ui.guide = { ...d, choose: false, slot, at: step === "add" ? 0 : d.steps.indexOf("settings"), error: "" };
          render();
        } else if (step === "next") {
          ui.guide = { ...d, at: Math.min(d.steps.length - 1, d.at + 1), error: "" };
          render();
        } else if (step === "backup") {
          void doBackup(backup ?? { how: "email", plan: "daily" });
        } else if (step === "photos") {
          backdrop?.open();
        } else if (step === "finish" && d.id === "site") {
          // Story O11: done is the address in the log (W1), so there's nothing to store here. W18's
          // two are this device's settings, as O10's is.
          const done = guideEntry();
          delete ui.guide;
          if (d.mode !== undefined) {
            const id = d.mode === "share" ? ("shared-site" as const) : ("join" as const);
            saveWhatNext({ ...whatNextSettings, done: [...new Set([...whatNextSettings.done, id])] });
            say(done !== undefined ? `${d.mode === "share" ? "Your shared site" : "Joined"}: ${pagesUrl(done.site)}` : "Done.");
            break;
          }
          say(done !== undefined ? `Your public site: done. It's at ${pagesUrl(done.site)}` : "Your public site: done.");
        } else if (step === "finish") {
          delete ui.guide;
          saveWhatNext({ ...whatNextSettings, done: [...new Set([...whatNextSettings.done, "device" as const])] });
          say("Another device: done. Import the newest backup there whenever it falls behind.");
        }
        break;
      }
      case "backup-later":
        backupPending = { ...backupPending, notNow: dayKey(now) };
        writeKey(BACKUP_PENDING_KEY, JSON.stringify(backupPending));
        say("No backup for now. cycle-in will ask again tomorrow.");
        break;
      case "import":
        root.querySelector<HTMLInputElement>("#import-file")?.click();
        break;
      case "import-video":
        root.querySelector<HTMLInputElement>("#video-file")?.click();
        break;
      case "close-picker":
        e.preventDefault();
        delete ui.picker;
        closeForms();
        render();
        break;
      case "pick-up":
      case "pick-down": {
        const node = target.dataset["node"];
        if (ui.picker !== undefined && node !== undefined) {
          moveNode(ui.picker, node, action === "pick-up" ? -1 : 1);
          refreshPickNodes();
        }
        break;
      }
      case "unfocus":
        e.preventDefault();
        location.hash = "";
        break;
      case "hist-gran": {
        const g = target.dataset["g"];
        if (g !== undefined && isPeriod(g)) {
          ui.histPeriod = g;
          delete ui.histAll;
          render();
        }
        break;
      }
      default:
        break;
    }
  });

  root.addEventListener("change", (e) => {
    // cast (any-registry): `change` fires only on form controls, and every control under root is
    // an <input>, <select> or <textarea>; `dataset`, `id` and `value` exist on all three, and
    // `files` is read only after `id` has identified a file <input>.
    const input = e.target as HTMLInputElement;
    if (input.dataset["action"] === "pick-toggle") {
      const node = input.dataset["node"];
      if (ui.picker !== undefined && node !== undefined) {
        toggleNode(ui.picker, node);
        refreshPickNodes();
      }
      return;
    }
    if (input.id === "hist-focus") {
      ui.histFocus = input.value;
      delete ui.histAll;
      render();
      return;
    }
    if (input.dataset["pubPhotos"] !== undefined) {
      const chosen = [...(input.files ?? [])];
      input.value = "";
      if (chosen.length > 0) void addPublishPhotos(chosen);
      return;
    }
    if (input.dataset["qsImport"] !== undefined) {
      const files = [...(input.files ?? [])];
      input.value = "";
      if (files.length > 0) void importOnWelcome(files);
      return;
    }
    if (input.dataset["qsUpload"] !== undefined) {
      const pf = input.files?.[0];
      input.value = "";
      if (pf) void addBackground("upload", (b) => b.addFile(pf));
      return;
    }
    if (input.dataset["proposed"] !== undefined) {
      const p = offered();
      const id = input.dataset["proposed"];
      const add = root.querySelector<HTMLButtonElement>('form[data-form="handed"] [type="submit"]');
      if (p === undefined || add === null) return;
      // Only the button changes, so the box being tapped stays put.
      const what = tick(p, id, input.checked);
      ui.proposed = { from: location.hash, what };
      const have = new Set(Object.keys(state.items));
      const n = picked(what, have).length;
      add.disabled = n === 0;
      add.textContent = addLabel(n, what.items.filter((i) => !have.has(i.id)).length);
      return;
    }
    if (input.id === "video-file") {
      const vf = input.files?.[0];
      input.value = ""; // let the same file be re-picked later
      if (vf) void loadVideoConfig(vf);
      return;
    }
    if (input.id !== "import-file") return;
    const f = input.files?.[0];
    if (f) {
      void (async () => {
        await doImport(f);
        closeForms();
        render();
      })();
    }
  });

  // Story W13 (ADR-0050): a phone may drop the page as soon as another app is in front.
  root.addEventListener("input", (e) => {
    if (e.target instanceof HTMLInputElement && ["category", "cat", "name"].includes(e.target.name)) hintShared();
    if (e.target instanceof HTMLInputElement && e.target.form?.classList.contains("itemform") === true) {
      previewEntry(e.target.form);
      if (e.target.name === "cat" && e.target.value === "") e.target.form.querySelector<HTMLInputElement>('[name="category"]')?.focus();
    }
    if (!(e.target instanceof Element) || e.target.closest('form[data-form="publish"]') === null) return;
    keepPublishForm();
    savePublish();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden") return;
    keepPublishForm();
    savePublish();
  });

  root.addEventListener("submit", (e) => {
    // cast (any-registry): `submit` fires only on <form> elements.
    const form = e.target as HTMLFormElement;
    const kind = form.dataset["form"];
    if (kind === undefined) return;
    e.preventDefault();
    const data = new FormData(form);
    const str = (name: string): string => {
      const v = data.get(name);
      return typeof v === "string" ? v.trim() : "";
    };
    /** The form's cadence kind, or undefined (and an error shown) if it isn't one we know. */
    const cadenceKind = (): Cadence["kind"] | undefined => {
      const v = str("kind");
      if (isCadenceKind(v)) return v;
      say(`"${v}" isn't a cadence this app knows`, true);
      return undefined;
    };
    /** The days ticked for a weekly item. */
    const days = (): number[] => data.getAll("day").map(Number);
    const num = (name: string): number | undefined => {
      const v = Number(str(name));
      return Number.isFinite(v) && v > 0 ? v : undefined;
    };
    const now = new Date();

    if (kind === "publish") {
      // Story W2: the preview, built exactly as it will be committed.
      const p = ui.publish;
      if (p === undefined || p.reading !== undefined) return;
      keepPublishForm();
      const preview = makePreview(p);
      if (preview === undefined) return;
      dropFiles(p);
      ui.publish = typeof preview === "string" ? { ...p, error: preview } : { ...p, stage: "preview", error: "", preview, opened: false };
      render();
      return;
    }

    if (kind === "sharing") {
      // Story S2 (ADR-0058): the private repo, and who you are in it, into the log.
      const repo = parseSite(str("repo"));
      const name = cleanAuthor(str("name"));
      sync.setupError =
        repo === undefined ? "That isn't a GitHub repo's address. It looks like https://github.com/our-farm/our-shared-items."
        : state.sites.some((x) => sameSite(x.site, repo)) ? "That's your public site. Shared items need a private repo of their own."
        : name === undefined ? "Type your name, so they know who did what."
        : "";
      if (repo === undefined || name === undefined || sync.setupError !== "") {
        render();
        return;
      }
      // The same person as before, if sharing was on once: a new id would double what they've done.
      const was = events.reduce<string | undefined>((id, x) => (x.kind === "sharing-set" ? (x.person ?? id) : id), undefined);
      void dispatch({ kind: "sharing-set", repo: repoUrl(repo), person: was ?? newId(), name });
      return;
    }

    if (kind === "sharekey") {
      const repo = state.sharing?.repo;
      if (repo === undefined || sync.keyForm.busy || sameAddress(location.href, repo)) return;
      const k = parseKey(str("key"));
      if (!k.ok) {
        sync.keyForm = { error: k.error, busy: false };
        render();
        return;
      }
      sync.keyForm = { error: "", busy: true };
      render();
      void isPrivate(repo, k.key).then(
        (ok) => {
          sync.keyForm = { error: ok ? "" : syncTrouble("public", repo), busy: false };
          if (ok) {
            siteKeys = withKey(siteKeys, repo, k.key);
            joinedNow();
            writeKey(SITE_KEY, JSON.stringify(siteKeys));
          }
          render();
          if (ok) void syncNow();
        },
        (e: unknown) => {
          const status = e instanceof GitHubRefused ? e.status : 0;
          // A member's key reaches nothing until the owner approves it, and GitHub shows it only once.
          const waits = status === 403 || status === 404;
          if (waits) {
            siteKeys = withKey(siteKeys, repo, k.key);
            joinedNow();
            writeKey(SITE_KEY, JSON.stringify(siteKeys));
            sync.trouble = syncTrouble(status, repo);
            sync.waiting = true;
          }
          sync.keyForm = { error: waits ? "" : syncTrouble(status, repo), busy: false };
          render();
        }
      );
      return;
    }

    if (kind === "share-item") {
      const it = state.items[str("item")];
      if (it === undefined) return;
      // ADR-0063: a how-to goes too, so it's seen first. On the item itself it's already showing.
      if (it.howto !== undefined && it.shared !== true) {
        ui.shareAsk = it.id;
        render();
        root.querySelector<HTMLElement>('.share-ask [data-action="share-start"]')?.focus();
        return;
      }
      shareItem(it);
      return;
    }

    if (kind === "howto") {
      const it = state.items[form.dataset["item"] ?? ""];
      const words = cleanHowto(str("howto"));
      if (it === undefined) return;
      if (words === undefined) {
        sayInPlace(`A how-to is at most ${String(MAX_HOWTO)} characters.`);
        return;
      }
      closeForms();
      if (words === (it.howto ?? "")) {
        render();
        return;
      }
      ui.status = words === "" ? `${it.name} has no how-to now` : `saved how to do ${it.name}`;
      ui.statusError = false;
      void dispatch({ kind: "item-howto", itemId: it.id, text: words });
      return;
    }

    if (kind === "group-accept") {
      // Story S3 (ADR-0060): one yes; its items, and later ones, are added by what follows from it.
      const groupId = form.dataset["group"];
      const category = categoryName(matchCategory(str("category"), categoriesOf(state)));
      if (groupId === undefined || category === undefined) return;
      ui.status = `Added to ${category}.`;
      ui.statusError = false;
      void dispatch({ kind: "group-joined", groupId, category });
      return;
    }

    if (kind === "handed") {
      // Story S1 (ADR-0061): theirs from here on. Each keeps its id, for if it's shared through a repo later.
      const list = offered();
      const category = categoryName(matchCategory(str("category"), categoriesOf(state)));
      if (list === undefined || category === undefined) return;
      const fresh = picked(list, new Set(Object.keys(state.items)));
      if (fresh.length === 0) return;
      delete ui.proposed;
      if (changeCount(events) === 0) {
        // New to cycle-in: the chores first. Backups are asked about once there's something of theirs to
        // lose, and the quick starts stay under What next?.
        backupPending = { notNow: dayKey(new Date()), restored: fresh.length };
        writeKey(BACKUP_PENDING_KEY, JSON.stringify(backupPending));
        saveWhatNext({ ...whatNextSettings, dismissed: true });
      }
      markQuickstartSeen();
      delete ui.quick;
      ui.status = `Added ${fresh.length === 1 ? "1 thing" : `${String(fresh.length)} things`} to ${category}.`;
      ui.statusError = false;
      history.replaceState(null, "", "#"); // the board, and Back doesn't come here again
      void dispatch(...fresh.flatMap((i): EventInput[] => addInputs(i, category)));
      return;
    }

    if (kind === "proposed") {
      const p = offered();
      const id = form.dataset["item"];
      const cadKind = str("kind");
      const howto = cleanHowto(str("howto"));
      if (p === undefined || id === undefined || !isCadenceKind(cadKind)) return;
      const made = oftenFrom(cadKind, str, data.getAll("day").map(Number));
      if (!made.ok) {
        sayOnForm(form, cadenceRefusal(made.reason));
        return;
      }
      const next = howto !== undefined ? change(p, { id, name: str("name"), cadence: made.cadence, ...(howto !== "" ? { howto } : {}) }) : undefined;
      if (next === undefined) {
        sayOnForm(form, "Say what it is, in a few words.");
        return;
      }
      offer(next, `[data-action="proposed-change"][data-item="${CSS.escape(id)}"]`);
      return;
    }

    if (kind === "share-have") {
      // Story S1: a list handed over earlier, now shared: one yes for those already here.
      const all = state.sharedOffers.filter((o) => o.have === true && o.group?.id === form.dataset["group"]);
      const first = all[0];
      const into = first !== undefined ? state.items[first.itemId]?.category : undefined;
      if (first?.group === undefined || into === undefined) return;
      const { id } = first.group;
      void dispatch(
        ...(state.joinedGroups[id] === undefined && !state.sharedOffers.some((o) => o.group?.id === id && o.have !== true) ? [{ kind: "group-joined" as const, groupId: id, category: into }] : []),
        ...all.flatMap((o) => {
          const has = state.items[o.itemId];
          return has !== undefined ? shareToo(o, has) : [];
        })
      );
      return;
    }

    if (kind === "share-accept") {
      const o = state.sharedOffers.find((x) => x.itemId === form.dataset["item"]);
      if (o === undefined) return;
      const has = state.items[o.itemId];
      if (has !== undefined) {
        void dispatch(...shareToo(o, has));
        return;
      }
      const category = matchCategory(str("category"), categoriesOf(state));
      if (category === "") return;
      void dispatch(...takeInputs(o, category));
      return;
    }

    if (kind === "sitekey") {
      // Story W11 (ADR-0046): checked with GitHub before it's kept, and kept on this device only.
      const site = workingEntry()?.site;
      // Open under a post's preview, or always on O11's last step.
      if (site === undefined || ui.keyForm?.busy === true || sameAddress(location.href, site)) return;
      const k = parseKey(str("key"));
      if (!k.ok) {
        ui.keyForm = { error: k.error, busy: false };
        render();
        return;
      }
      ui.keyForm = { error: "", busy: true };
      render();
      void checkKey(site, k.key).then(
        (name) => {
          siteKeys = withKey(siteKeys, site, k.key);
          writeKey(SITE_KEY, JSON.stringify(siteKeys));
          delete ui.keyForm;
          say(`Key saved. It reaches ${name}, and Publish is one tap on this device now.`);
        },
        (e: unknown) => {
          ui.keyForm = { error: refusal(e instanceof GitHubRefused ? e.status : 0, site), busy: false };
          render();
        }
      );
      return;
    }

    if (kind === "org") {
      // Story W18: the organization the shared site goes in, for GitHub's new-repo page.
      const g = ui.guide;
      if (g?.id !== "site") return;
      const org = parseOwner(str("org"));
      ui.guide = org === undefined ? { ...g, error: "That isn't an organization's name. It's letters, digits and hyphens, like our-farm." } : { ...g, org, at: g.at + 1, error: "" };
      render();
      return;
    }

    if (kind === "site") {
      // Story W1 (ADR-0035): the site's repo, into the log; O11 goes on to naming the site.
      const g = ui.guide;
      if (g?.id !== "site") return;
      const site = parseSite(str("repo"));
      if (site === undefined) {
        ui.guide = { ...g, error: "That isn't a GitHub repo's address. It looks like https://github.com/you/my-cycle-in." };
        render();
        return;
      }
      const authorText = str("author").trim();
      const author = cleanAuthor(authorText);
      if (authorText !== "" && author === undefined) {
        ui.guide = { ...g, error: `Your name on posts is at most ${String(MAX_AUTHOR)} characters.` };
        render();
        return;
      }
      // W20 (ADR-0055): the slot being changed or added; the first site's events keep their old shape.
      const slot = g.slot ?? FIRST_SLOT;
      if (state.sites.some((s) => s.slot !== slot && sameSite(s.site, site))) {
        ui.guide = { ...g, error: "That's already one of your sites." };
        render();
        return;
      }
      ui.guide = { ...g, slot, at: g.at + 1, error: "" };
      ui.status = `Your site's repo is ${site.owner}/${site.repo}.${author !== undefined ? ` Your posts are signed ${author}.` : ""}`;
      ui.statusError = false;
      // ADR-0054: your name rides on the same event as the address.
      void dispatch({
        kind: "site-set",
        repo: `https://github.com/${site.owner}/${site.repo}`,
        ...(author !== undefined ? { author } : {}),
        ...(slot !== FIRST_SLOT ? { slot } : {}),
      });
      return;
    }

    if (kind === "backup") {
      const how = BACKUP_HOWS.find((x) => x === str("backup-how")) ?? "email";
      const plan = BACKUP_PLANS.find((x) => x === str("backup-plan")) ?? "daily";
      const chosen: BackupSettings = { how, plan, ...(backup?.last !== undefined ? { last: backup.last } : {}) };
      backup = chosen;
      writeKey(BACKUP_KEY, JSON.stringify(chosen));
      ui.backupPlanOpen = false;
      render();
      void doBackup(chosen);
      return;
    }

    if (kind === "qs") {
      const step = ui.quick?.step;
      if (step === "bg-search") {
        const q = str("q").trim();
        if (q === "") {
          ui.quickError = "Type a word or two to search for.";
          render();
        } else {
          ui.quickError = "";
          void searchBackground(q);
        }
      }
      else if (step === "effort") answer({ type: "effort", name: str("effort") }, `Name the effort in a few words, at most ${String(MAX_CATEGORY)} characters.`);
      else if (step === "effort-under") {
        const categories = new FormData(form).getAll("under").filter((v): v is string => typeof v === "string");
        answer({ type: "under", categories }, "");
      }
      else if (step === "thing") answer({ type: "thing", name: str("name") }, "Type what it is, in a few words.");
      else if (step === "often") {
        const kindNow = cadenceKind();
        if (kindNow === undefined) return;
        const made = oftenFrom(kindNow, str, days());
        if (made.ok) answer({ type: "often", cadence: made.cadence }, "");
        else sayOnForm(form, cadenceRefusal(made.reason));
      } else if (step === "part-of") {
        answer({ type: "part-of", category: matchCategory(formCategory(form), categoriesOf(state)) }, `A category is at most ${String(MAX_CATEGORY)} characters.`);
      } else if (step === "video") {
        const id = youtubeId(str("video"));
        if (id === undefined) {
          ui.quickError = "That doesn't look like a YouTube link. Copy it from the Share button.";
          render();
        } else answer({ type: "video", id, name: str("name") }, "Say what you'll call it, in a few words.");
      } else if (step === "video-part") {
        const start = str("start") === "" ? undefined : parseTime(str("start"));
        const end = str("end") === "" ? undefined : parseTime(str("end"));
        if ((str("start") !== "" && start === undefined) || (str("end") !== "" && end === undefined)) {
          ui.quickError = "Times are minutes:seconds, like 1:30.";
          render();
        } else answer({ type: "range", start, end }, "The end has to come after the start.");
      }
      return;
    }

    if (kind === "research") {
      const cat = form.dataset["cat"];
      if (cat === undefined) return;
      const had = state.categories.byName[cat]?.research;
      const typed = str("url");
      const url = researchUrl(typed);
      if (typed !== "" && url === undefined) {
        ui.researchError = "That isn't a web address. Copy it from your browser's address bar.";
        render();
        root.querySelector<HTMLInputElement>('form[data-form="research"] [name="url"]')?.focus();
        return;
      }
      delete ui.researchCat;
      delete ui.researchError;
      if (url === had) {
        render();
        return;
      }
      ui.status = url !== undefined ? `${cat} links to its research` : `${cat} no longer links to its research`;
      ui.statusError = false;
      void dispatch({ kind: "category-researched", category: cat, ...(url !== undefined ? { url } : {}) });
      return;
    }

    if (kind === "arrange") {
      const cat = form.dataset["cat"];
      if (cat === undefined) return;
      const info = state.categories.byName[cat] ?? {};
      const labelRaw = str("label");
      const label: CategoryLabel | undefined =
        labelRaw === "skill" || labelRaw === "effort" ? labelRaw : undefined;
      const parent = str("parent") === "" ? undefined : str("parent");
      const name = categoryName(str("name"));
      if (name === undefined) {
        ui.status = `A name can't be empty, and is at most ${String(MAX_CATEGORY)} characters.`;
        ui.statusError = true;
        render();
        return;
      }
      const out: EventInput[] = [];
      if (label !== info.label)
        out.push({ kind: "category-labeled", category: cat, ...(label !== undefined ? { label } : {}) });
      if (parent !== info.parent)
        out.push({ kind: "category-placed", category: cat, ...(parent !== undefined ? { parent } : {}) });
      if (name !== cat) out.push({ kind: "category-renamed", from: cat, to: name });
      delete ui.arrangeCat;
    delete ui.researchCat;
    delete ui.researchError;
      if (out.length === 0) {
        render();
        return;
      }
      const merging = name !== cat && categoriesOf(state).includes(name);
      ui.status = merging ? `${cat} is now part of ${name}` : `saved ${name}`;
      ui.statusError = false;
      if (name !== cat) location.hash = `#focus/${encodeURIComponent(name)}`;
      void dispatch(...out);
      return;
    }

    if (kind === "log" || kind === "panel-log") {
      const minutes = num("minutes");
      if (minutes === undefined) return;
      const itemId = form.dataset["item"];
      const item = itemId !== undefined ? state.items[itemId] : undefined;
      const category = item?.category ?? form.dataset["cat"] ?? "";
      if (category === "") return;
      const subCategory =
        item?.subCategory ?? (str("subCategory") !== "" ? str("subCategory") : undefined);
      const notes = str("notes") !== "" ? str("notes") : undefined;
      const tags = [
        ...new Set(
          str("tags")
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t !== "")
        ),
      ];
      closeForms();
      // Status set before dispatch — dispatch renders, so this lands in one
      // pass (and no verb leaves the previous message standing).
      ui.status = `logged ${fmtMin(minutes)} to ${item?.name ?? category}`;
      ui.statusError = false;
      void dispatch({
        kind: "time-logged",
        entryId: newId(),
        category,
        effectiveDate: dayKey(now),
        minutes,
        ...(subCategory !== undefined ? { subCategory } : {}),
        ...(tags.length > 0 ? { tags } : {}),
        ...(item !== undefined ? { itemId: item.id } : {}),
        ...(notes !== undefined ? { notes } : {}),
      });
    } else if (kind === "edit-entry") {
      // Story T2 (ADR-0029): one log-corrected with only the fields that changed.
      const entry = state.logEntries.find((l) => l.id === form.dataset["entry"]);
      if (entry === undefined) return;
      const minutes = str("minutes") !== "" ? num("minutes") : undefined;
      if (str("minutes") !== "" && (minutes === undefined || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440)) {
        sayInPlace("minutes is a whole number from 1 to 1440");
        return;
      }
      // ADR-0070: a Done's own minutes are edited without a day.
      const day = form.querySelector('[name="day"]') !== null ? str("day") : entry.effectiveDay;
      if (!isDayKey(day) || day > dayKey(new Date())) {
        sayInPlace("choose a day up to today");
        return;
      }
      const patch: { minutes?: number; effectiveDate?: string } = {
        ...(minutes !== undefined && minutes !== entry.minutes ? { minutes } : {}),
        ...(day !== entry.effectiveDay ? { effectiveDate: day } : {}),
      };
      closeForms();
      if (Object.keys(patch).length === 0) {
        say("nothing changed");
        return;
      }
      const changes = [
        patch.minutes !== undefined ? `${entry.minutes !== undefined ? fmtMin(entry.minutes) : "—"} → ${fmtMin(patch.minutes)}` : "",
        patch.effectiveDate !== undefined ? `${fmtDay(entry.effectiveDay)} → ${fmtDay(patch.effectiveDate)}` : "",
      ].filter((x) => x !== "");
      ui.status = `${entry.category}: ${changes.join(", ")}${patch.effectiveDate === undefined ? ` on ${fmtDay(entry.effectiveDay)}` : ""}`;
      ui.statusError = false;
      void dispatch({ kind: "log-corrected", targetEntryId: entry.id, patch });
    } else if (kind === "done-other") {
      const minutes = num("minutes");
      if (minutes !== undefined) changeDoneTime(minutes); // the box itself refuses what isn't minutes
    } else if (kind === "cadence") {
      const itemId = form.dataset["item"];
      if (itemId === undefined) return;
      const cadKind = cadenceKind();
      if (cadKind === undefined) return;
      const made = oftenFrom(cadKind, str, days());
      if (!made.ok) {
        sayOnForm(form, cadenceRefusal(made.reason));
        return;
      }
      const cadName = state.items[itemId]?.name ?? "that";
      closeForms();
      const cad = made.cadence;
      ui.status = `"${cadName}" is now ${oftenText(cad)}`;
      ui.statusError = false;
      void dispatch({ kind: "cadence-changed", itemId, cadence: cad });
    } else if (kind === "category") {
      const item = state.items[form.dataset["item"] ?? ""];
      const category = categoryName(matchCategory(formCategory(form), categoriesOf(state)));
      if (item === undefined || category === undefined) return;
      const out = moveItem(state, item, category, data.get("bring") !== null);
      closeForms();
      if (out.length === 0) {
        say(`${item.name} is already in ${category}`);
        return;
      }
      ui.status = `moved "${item.name}" to ${category}${out.length > 1 ? ", with what it logged" : ""}`;
      ui.statusError = false;
      void dispatch(...out);
    } else if (kind === "add") {
      const name = str("name");
      const category = matchCategory(formCategory(form), categoriesOf(state)) || GENERAL;
      if (name === "") return;
      const addKind = cadenceKind();
      if (addKind === undefined) return;
      const subCategory = str("subCategory") !== "" ? str("subCategory") : undefined;
      const made = oftenFrom(addKind, str, days());
      if (!made.ok) {
        sayOnForm(form, cadenceRefusal(made.reason));
        return;
      }
      closeForms();
      const when = daysText(made.cadence);
      ui.status = `added "${name}" to ${category}${when !== "" ? `. It shows on ${when}` : ""}`;
      ui.statusError = false;
      ui.addedTo = category;
      void dispatch({
        kind: "item-added",
        item: {
          id: newId(),
          name,
          category,
          cadence: made.cadence,
          ...(subCategory !== undefined ? { subCategory } : {}),
        },
      });
    } else if (kind === "picker") {
      const p = ui.picker;
      if (p === undefined) return;
      const name = str("name");
      const category = str("category") === "" ? GENERAL : matchCategory(str("category"), categoriesOf(state));
      if (name === "") return;
      const pickKind = cadenceKind();
      if (pickKind === undefined) return;
      const subCategory =
        str("subCategory") !== "" ? str("subCategory") : undefined;
      const made = oftenFrom(pickKind, str, days());
      if (!made.ok) return; // only a due date can be refused, and this form has none
      const steps = pickerSteps(p);
      delete ui.picker;
      closeForms();
      void dispatch({
        kind: "item-added",
        item: {
          id: newId(),
          name,
          category,
          cadence: made.cadence,
          ...(subCategory !== undefined ? { subCategory } : {}),
          // Always carried, even with no steps chosen: this came from a video,
          // and the provenance is worth keeping (an empty `steps` just means
          // "no step sequence" — `stepProgress` returns undefined for it).
          bvSource: {
            showId: slugify(p.show.title),
            showTitle: p.show.title,
            steps,
          },
        },
      });
      const n = steps.length;
      say(
        n > 0
          ? `added "${name}" — ${String(n)} step${n === 1 ? "" : "s"}, starting at step 1`
          : `added "${name}" — no steps chosen, so it has no step sequence`
      );
    } else if (kind === "loop") {
      const itemId = form.dataset["item"];
      const nodeId = form.dataset["node"];
      const item = itemId !== undefined ? state.items[itemId] : undefined;
      const step = item?.bvSource?.steps.find((s) => s.nodeId === nodeId);
      if (item === undefined || step === undefined) return;
      const playerUrl = str("playerUrl");
      // `type="url"` accepts javascript:/data:; the loop link must be a web address (ADR-0017).
      if (loopLink(playerUrl, step.nodeId) === undefined) {
        sayInPlace("the player link needs to start with http:// or https://");
        return;
      }
      closeForms();
      ui.status = `Start on "${item.name}" now opens ${step.title} on a loop`;
      ui.statusError = false;
      void dispatch({ kind: "loop-step-set", itemId: item.id, nodeId: step.nodeId, playerUrl });
    } else if (kind === "checkin") {
      const itemId = form.dataset["item"];
      const item = itemId !== undefined ? state.items[itemId] : undefined;
      if (item === undefined) return;
      // Story C4: any combination submits, and neither is a bare check-in. A
      // link, when given, must still be http(s): `type="url"` happily accepts
      // `javascript:`/`data:`/`mailto:`. On a refusal the form stays open (and
      // its typed-in values with it) so the link can be fixed.
      const minutes = num("minutes");
      const checkin = checkinFields({
        link: str("link"),
        notes: str("notes"),
        ...(minutes !== undefined ? { minutes } : {}),
      });
      if (!checkin.ok) {
        sayInPlace("a check-in link needs to start with http:// or https://");
        return;
      }
      const nodeId = checkinStep(item)?.nodeId;
      const tags = [...new Set(str("tags").split(",").map((t) => t.trim()).filter((t) => t !== ""))];
      closeForms();
      ui.status = minutes !== undefined ? `logged ${fmtMin(minutes)} to ${item.name}` : `saved to ${item.name}'s log`;
      ui.statusError = false;
      void dispatch({
        kind: "time-logged",
        entryId: newId(),
        category: item.category,
        itemId: item.id,
        effectiveDate: dayKey(now),
        ...checkin.fields,
        ...(nodeId !== undefined ? { nodeId } : {}),
        ...(tags.length > 0 ? { tags } : {}),
        ...(item.subCategory !== undefined
          ? { subCategory: item.subCategory }
          : {}),
      });
    }
  });

  // History chart tooltips: enhance, never gate — the entries table below
  // carries the same values. Same content on keyboard focus as on hover.
  root.addEventListener("pointerover", (e) => {
    // cast (any-registry): pointer events on elements under root target elements; `closest`
    // null-checks the match.
    const col = (e.target as Element).closest(".col");
    if (col) showHistTip(col);
    else hideHistTip();
  });
  root.addEventListener("pointerout", (e) => {
    // cast (any-registry): `relatedTarget` is an element or null for pointer events on this tree
    // (never a non-element EventTarget); null is handled.
    const to = e.relatedTarget as Element | null;
    if (!to || !to.closest(".col")) hideHistTip();
  });
  root.addEventListener("focusin", (e) => {
    // cast (any-registry): focus events target focusable elements; `closest` null-checks the
    // match.
    const col = (e.target as Element).closest(".col");
    if (col) showHistTip(col);
  });
  root.addEventListener("focusout", () => {
    hideHistTip();
  });

  root.addEventListener("keydown", (e) => {
    const more = root.querySelector<HTMLDetailsElement>(".more-menu[open]");
    if (e.key !== "Escape" || more === null) return;
    more.open = false;
    more.querySelector("summary")?.focus();
  });

  let resizeTimer: number | undefined;
  window.addEventListener("resize", () => {
    if (histModel === undefined) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const chart = root.querySelector<HTMLElement>("#hist-chart");
      if (chart && histModel !== undefined) {
        chart.innerHTML = chartSvg(histModel, chart.clientWidth || 640);
      }
    }, 120);
  });

  window.addEventListener("hashchange", (e) => {
    // Story O15: the "where it's kept" page goes over everything and closes nothing, so a form or
    // quick start open underneath is still there on the way back.
    if (location.hash === "#kept") {
      keptFrom ??= { url: e.oldURL, scroll: window.scrollY };
      render();
      window.scrollTo(0, 0); // its footer link is at the bottom of a long page
      return;
    }
    const from = keptFrom;
    keptFrom = undefined;
    if (from !== undefined && from.url === e.newURL) {
      render();
      window.scrollTo(0, from.scroll);
      return;
    }
    // Story O13 opens a publish form and moves to its item's page: keep that form.
    if ((ui.publishAsk ?? ui.publish)?.place !== location.hash) closeForms();
    delete ui.histMenu;
    delete ui.histFixing;
    delete ui.histPosting;
    delete ui.removeDoneAsk;
    delete ui.shareCat;
    delete ui.handCat;
    delete ui.arrangeCat;
    delete ui.researchCat;
    delete ui.researchError;
    delete ui.addedTo;
    delete ui.floats;
    delete ui.showAll;
    render();
  });

  // Story W10 (ADR-0051): saved posts' photos go in the photos backup, which the backdrop writes.
  backdrop?.usePostPhotos({
    ids: () => [...new Set(full.savedPosts.flatMap((p) => p.photos.map((ph) => ph.id)))].filter((id) => photosHere.has(id)),
    get: async (id) => (await postPhotos)?.get(id),
    wants: (id) => !photosHere.has(id) && !full.droppedPostPhotos.includes(id),
    add: async (id, blob) => {
      await putPostPhoto(id, blob);
      const ph = ui.publish?.photos.find((x) => x.id === id);
      if (ph !== undefined && ph.blob === undefined) {
        ph.blob = blob;
        ph.url = URL.createObjectURL(blob);
      }
    },
    added: render,
    backupChanged: () => {
      if (movedTo !== undefined || (location.hash === "#private" && !demo)) render();
    },
  });
  // Story S2: hear what others did on opening, on coming back to it, and once there's a connection.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void syncNow();
  });
  window.addEventListener("online", () => void syncNow());
  await restorePublish();
  void syncNow();
  // Story W18: a quick start left open picks up on the same step.
  const kept = parseGuide(readKey(guideKey));
  if (kept !== undefined && ui.guide === undefined) ui.guide = { ...kept, error: "" };
  // Story W18 (ADR-0057): a partner's link names the site to join; it's taken off the address.
  // Story S2: someone's link to share items; kept until it's set up, and taken off the address.
  const share = shareFrom(location.search);
  if (share !== undefined) {
    const now = full.sharing?.repo;
    if (now === undefined) writeKey(JOINING_KEY, `${share.owner}/${share.repo}`);
    else if (!demo && !sameSite(now, share)) {
      ui.status = `You already share through ${repoName(now)}. To use ${repoName(share)}, stop using that one first, then open the link again.`;
      ui.statusError = true;
    }
    delete ui.quick;
    delete ui.guide;
    history.replaceState(null, "", `${location.pathname}#sharing`);
    render();
    return;
  }
  const join = joinFrom(location.search);
  if (join !== undefined) {
    history.replaceState(null, "", `${location.pathname}${location.hash}`);
    startJoin(join);
    return;
  }
  render();
}
