// Story S2 (ADR-0058, ADR-0059): items shared with someone else. What leaves is built here field by
// field from this device's log, and what arrives is checked here. Pure: nothing is sent from here.
import type { CycleEvent } from "./events";
import { compareEvents } from "./events";
import { weekDays } from "./cadence";
import { cleanHowto } from "./howto";
import { dayKey } from "./time";
import { isCadenceKind, type Cadence, type ItemState, type State } from "./types";

export interface Person {
  id: string;
  name: string;
}

/** Story S3 (ADR-0060): the shared category an item came with. Its name is only a suggestion. */
export interface SharedGroup {
  id: string;
  name: string;
}

/** A category you share as a whole. */
export interface SharedCategory {
  id: string;
  category: string;
}

/** One thing said about a shared item. Never its tags, nor its category unless that's shared as a whole (ADR-0060). */
export type SharedFact =
  | { kind: "offer"; name: string; cadence: Cadence; lastDoneDay?: string; howto?: string; group?: SharedGroup }
  | { kind: "stop" }
  | { kind: "done"; day: string }
  | { kind: "log"; entryId: string; day: string; minutes?: number; notes?: string }
  | { kind: "fix"; entryId: string; day?: string; minutes?: number; notes?: string; removed?: boolean }
  | { kind: "rename"; name: string }
  | { kind: "cadence"; cadence: Cadence }
  /** Story S4 (ADR-0063): "" when it was taken away. */
  | { kind: "howto"; text: string }
  /** Takes back the fact made from that event. Only its maker's own. */
  | { kind: "undo"; target: string };

/** A fact as it travels. `id` and `at` are those of the event it was made from. */
export interface SharedEvent {
  id: string;
  at: string;
  itemId: string;
  by: Person;
  fact: SharedFact;
}

/** What someone else did on a shared item: a Done, or time and notes. Kept apart from your own log
 * entries, so no sum of yours can count it. */
export interface SharedCheckin {
  id: string;
  itemId: string;
  by: Person;
  at: string;
  day: string;
  done: boolean;
  minutes?: number;
  notes?: string;
}

/** An item someone shared that you've neither accepted nor declined, as it is now. */
export interface SharedOffer {
  itemId: string;
  by: Person;
  at: string;
  name: string;
  cadence: Cadence;
  lastDoneDay?: string;
  howto?: string;
  /** You already have this item, from a backup of theirs or the other way round, but don't share it. */
  have?: true;
  /** The category it was shared with, when that was shared as a whole. */
  group?: SharedGroup;
}

const get = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null ? Reflect.get(v, key) : undefined);
const text = (v: unknown): string | undefined => (typeof v === "string" && v !== "" ? v : undefined);
const whole = (v: unknown): number | undefined => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : undefined);

const day = (v: unknown): string | undefined => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : undefined;
};

/** A time only in the form the log sorts by. */
const time = (v: unknown): string | undefined => {
  if (typeof v !== "string") return undefined;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString() === v ? v : undefined;
};

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((d: unknown): d is number => typeof d === "number") : []);

export function parseCadence(v: unknown): Cadence | undefined {
  const kind = text(get(v, "kind"));
  if (kind === undefined || !isCadenceKind(kind)) return undefined;
  const hour = whole(get(get(v, "atTime"), "hour"));
  const minute = whole(get(get(v, "atTime"), "minute"));
  const due = day(get(v, "due"));
  const leadDays = whole(get(v, "leadDays"));
  const days = weekDays({ kind, days: list(get(v, "days")) });
  return {
    kind,
    ...(hour !== undefined && minute !== undefined && hour < 24 && minute < 60 ? { atTime: { hour, minute } } : {}),
    ...(due !== undefined ? { due } : {}),
    ...(leadDays !== undefined ? { leadDays } : {}),
    ...(days.length > 0 ? { days, ...(get(v, "everyDay") === true ? { everyDay: true as const } : {}) } : {}),
  };
}

const howtoOf = (v: unknown): { howto?: string } => {
  const how = cleanHowto(v);
  return how !== undefined && how !== "" ? { howto: how } : {};
};

/** Give an item its how-to, or take it away with "". */
export function setHowto(it: { howto?: string }, text: string): void {
  if (text !== "") it.howto = text;
  else delete it.howto;
}

function parseFact(v: unknown): SharedFact | undefined {
  const name = text(get(v, "name"));
  const cadence = parseCadence(get(v, "cadence"));
  const entryId = text(get(v, "entryId"));
  const on = day(get(v, "day"));
  const minutes = whole(get(v, "minutes"));
  const notes = get(v, "notes");
  const said = {
    ...(minutes !== undefined ? { minutes } : {}),
    ...(typeof notes === "string" ? { notes } : {}),
  };
  switch (get(v, "kind")) {
    case "offer": {
      const last = day(get(v, "lastDoneDay"));
      const gid = text(get(get(v, "group"), "id"));
      const gname = text(get(get(v, "group"), "name"));
      return name !== undefined && cadence !== undefined
        ? { kind: "offer", name, cadence, ...(last !== undefined ? { lastDoneDay: last } : {}), ...howtoOf(get(v, "howto")), ...(gid !== undefined && gname !== undefined ? { group: { id: gid, name: gname } } : {}) }
        : undefined;
    }
    case "stop":
      return { kind: "stop" };
    case "done":
      return on !== undefined ? { kind: "done", day: on } : undefined;
    case "log":
      return entryId !== undefined && on !== undefined ? { kind: "log", entryId, day: on, ...said } : undefined;
    case "fix": {
      const removed = get(v, "removed");
      return entryId !== undefined
        ? { kind: "fix", entryId, ...(on !== undefined ? { day: on } : {}), ...said, ...(typeof removed === "boolean" ? { removed } : {}) }
        : undefined;
    }
    case "rename":
      return name !== undefined ? { kind: "rename", name } : undefined;
    case "cadence":
      return cadence !== undefined ? { kind: "cadence", cadence } : undefined;
    case "howto": {
      const how = cleanHowto(get(v, "text"));
      return how !== undefined ? { kind: "howto", text: how } : undefined;
    }
    case "undo": {
      const target = text(get(v, "target"));
      return target !== undefined ? { kind: "undo", target } : undefined;
    }
    default:
      return undefined;
  }
}

/** Read one fact from outside, or undefined if it isn't one. Only the fields above are kept. */
export function parseShared(v: unknown): SharedEvent | undefined {
  const id = text(get(v, "id"));
  const at = time(get(v, "at"));
  const itemId = text(get(v, "itemId"));
  const person = text(get(get(v, "by"), "id"));
  const name = text(get(get(v, "by"), "name"));
  const fact = parseFact(get(v, "fact"));
  if (id === undefined || at === undefined || itemId === undefined || person === undefined || name === undefined || fact === undefined) return undefined;
  return { id, at, itemId, by: { id: person, name }, fact };
}

/** Everything this log says to the other person. Only events made while their item was shared count,
 * so what came before sharing, or after it ended, never goes. */
export function outgoing(events: readonly CycleEvent[], me: Person): SharedEvent[] {
  const byId = new Map<string, CycleEvent>();
  for (const e of events) if (!byId.has(e.id)) byId.set(e.id, e);
  const retracted = new Set<string>();
  for (const e of byId.values()) if (e.kind === "event-retracted") retracted.add(e.targetEventId);

  const out: SharedEvent[] = [];
  const on = new Set<string>();
  /** The item each event that was sent is about, for an undo of it. */
  const sent = new Map<string, string>();
  /** The item each log entry that was sent is about, for a correction of it. */
  const entries = new Map<string, string>();
  const say = (e: CycleEvent, itemId: string, fact: SharedFact): void => {
    sent.set(e.id, itemId);
    // Taken back, only the undo goes, not what it said.
    if (!retracted.has(e.id)) out.push({ id: e.id, at: e.at, itemId, by: me, fact });
  };
  for (const e of [...byId.values()].sort(compareEvents)) {
    switch (e.kind) {
      case "item-shared":
        if (!retracted.has(e.id)) on.add(e.itemId);
        say(e, e.itemId, {
          kind: "offer",
          name: e.name,
          cadence: e.cadence,
          ...(e.lastDoneDay !== undefined ? { lastDoneDay: e.lastDoneDay } : {}),
          ...howtoOf(e.howto),
          ...(e.group !== undefined ? { group: e.group } : {}),
        });
        break;
      case "item-unshared":
        if (!on.has(e.itemId)) break;
        if (!retracted.has(e.id)) on.delete(e.itemId);
        say(e, e.itemId, { kind: "stop" });
        break;
      case "item-done":
        if (on.has(e.itemId)) say(e, e.itemId, { kind: "done", day: e.effectiveDate ?? dayKey(new Date(e.at)) });
        break;
      case "time-logged":
        if (e.itemId === undefined || !on.has(e.itemId)) break;
        entries.set(e.entryId, e.itemId);
        say(e, e.itemId, {
          kind: "log",
          entryId: e.entryId,
          day: e.effectiveDate ?? dayKey(new Date(e.at)),
          ...(e.minutes !== undefined ? { minutes: e.minutes } : {}),
          ...(e.notes !== undefined ? { notes: e.notes } : {}),
        });
        break;
      case "log-corrected": {
        const itemId = entries.get(e.targetEntryId);
        if (itemId === undefined || !on.has(itemId)) break;
        const { effectiveDate, minutes, notes, removed } = e.patch;
        if (effectiveDate === undefined && minutes === undefined && notes === undefined && removed === undefined) break;
        say(e, itemId, {
          kind: "fix",
          entryId: e.targetEntryId,
          ...(effectiveDate !== undefined ? { day: effectiveDate } : {}),
          ...(minutes !== undefined ? { minutes } : {}),
          ...(notes !== undefined ? { notes } : {}),
          ...(removed !== undefined ? { removed } : {}),
        });
        break;
      }
      case "item-renamed":
        if (on.has(e.itemId)) say(e, e.itemId, { kind: "rename", name: e.name });
        break;
      case "cadence-changed":
        if (on.has(e.itemId)) say(e, e.itemId, { kind: "cadence", cadence: e.cadence });
        break;
      case "item-howto": {
        const how = cleanHowto(e.text);
        if (on.has(e.itemId) && how !== undefined) say(e, e.itemId, { kind: "howto", text: how });
        break;
      }
      case "event-retracted": {
        const itemId = sent.get(e.targetEventId);
        // Undoing the share itself goes even though it's no longer on.
        if (itemId !== undefined && (on.has(itemId) || byId.get(e.targetEventId)?.kind === "item-shared"))
          say(e, itemId, { kind: "undo", target: e.targetEventId });
        break;
      }
      // Each person's own, never sent. Every kind is listed, so a new one has to be decided here.
      case "item-added":
      case "item-recategorized":
      case "item-archived":
      case "item-unarchived":
      case "item-held":
      case "item-released":
      case "item-started":
      case "priority-bumped":
      case "dismissed-today":
      case "impression-shown":
      case "bv-node-advanced":
      case "loop-step-set":
      case "loop-step-cleared":
      case "category-placed":
      case "category-labeled":
      case "category-renamed":
      case "category-researched":
      case "site-set":
      case "sharing-set":
      case "post-published":
      case "post-saved":
      case "post-deleted":
      case "share-declined":
      case "shared-received":
      case "category-shared": // its items each say so, with its name
      case "category-unshared":
      case "item-private": // yours to know (ADR-0080)
      case "category-private":
      case "group-joined":
        break;
      default:
        break; // a kind from a newer version: never sent
    }
  }
  return out;
}

/** The events to add for what arrived: checked, and only what this log hasn't got. Its own facts,
 * sent from this device or in its backup, are left out. */
export function receive(events: readonly CycleEvent[], arrived: readonly unknown[]): CycleEvent[] {
  const have = new Set(events.map((e) => e.id));
  const add: CycleEvent[] = [];
  for (const v of arrived) {
    const shared = parseShared(v);
    if (shared === undefined || have.has(shared.id)) continue;
    const id = `shared:${shared.by.id}:${shared.id}`;
    if (have.has(id)) continue;
    have.add(id);
    add.push({ id, at: shared.at, v: 1, kind: "shared-received", shared });
  }
  return add;
}

/** Remember a day an item was done, once. */
export function addDoneDay(it: ItemState, day: string): void {
  if (it.doneDays === undefined) it.doneDays = [day];
  else if (!it.doneDays.includes(day)) it.doneDays.push(day);
}

const later = (a: { at: string; id: string }, b: { at: string; id: string } | undefined): boolean =>
  b === undefined || a.at > b.at || (a.at === b.at && a.id > b.id);

/** Fold what others said into the items, after your own events. `events` are live and in order.
 * An item takes the latest name and cadence of either person's, and the latest day anyone did it, once
 * you've shared it too: nobody changes an item of yours before you say yes, or after you stop. */
export function foldShared(
  events: readonly CycleEvent[],
  items: Record<string, ItemState>,
  me?: string
): { sharedCheckins: SharedCheckin[]; sharedOffers: SharedOffer[] } {
  const mine = new Set(events.map((e) => e.id));
  const named = new Map<string, { at: string; id: string }>();
  const timed = new Map<string, { at: string; id: string }>();
  const told = new Map<string, { at: string; id: string }>();
  /** When you last said no to an item, or stopped sharing it. */
  const declined = new Map<string, string>();
  const everShared = new Set<string>();
  const facts: SharedEvent[] = [];
  for (const e of events) {
    if (e.kind === "item-renamed") named.set(e.itemId, e);
    else if (e.kind === "cadence-changed") timed.set(e.itemId, e);
    else if (e.kind === "item-howto") told.set(e.itemId, e);
    else if (e.kind === "share-declined") declined.set(e.itemId, e.at);
    else if (e.kind === "item-shared" || e.kind === "item-unshared") {
      if (e.kind === "item-shared") everShared.add(e.itemId);
      else declined.set(e.itemId, e.at);
      const it = items[e.itemId];
      if (it !== undefined) {
        if (e.kind === "item-shared") {
          it.shared = true;
          delete it.shareStopped;
        } else {
          delete it.shared;
          it.shareStopped = true;
        }
      }
    } else if (e.kind === "shared-received") {
      // A backup's payloads aren't checked on import, so it's checked here too.
      const s = parseShared(e.shared);
      if (s !== undefined && !mine.has(s.id)) facts.push(s);
    }
  }
  facts.sort((a, b) => (later(a, b) ? 1 : -1));

  const undone = new Set<string>();
  for (const f of facts) if (f.fact.kind === "undo") undone.add(`${f.by.id}|${f.fact.target}`);

  const checkins = new Map<string, SharedCheckin>();
  const removed = new Set<string>();
  const offers = new Map<string, SharedOffer>();
  for (const { id, at, itemId, by, fact } of facts) {
    if (undone.has(`${by.id}|${id}`)) continue;
    const has = items[itemId];
    // Past what was shared, it isn't theirs to change.
    const it = has?.shared === true || (everShared.has(itemId) && at <= (declined.get(itemId) ?? "")) ? has : undefined;
    const offer = offers.get(itemId);
    const did = (on: string): void => {
      if (it !== undefined) addDoneDay(it, on);
      if (it !== undefined && (it.lastDoneDay === undefined || on > it.lastDoneDay)) {
        it.lastDoneDay = on;
        it.lastDoneBy = by;
      }
      if (offer !== undefined && (offer.lastDoneDay === undefined || on > offer.lastDoneDay)) offer.lastDoneDay = on;
    };
    switch (fact.kind) {
      case "offer":
        if (by.id !== me && has?.shared !== true)
          offers.set(itemId, { ...(has !== undefined ? { have: true as const } : {}), itemId, by, at, name: fact.name, cadence: fact.cadence, ...howtoOf(fact.howto), ...(fact.group !== undefined ? { group: fact.group } : {}), ...(fact.lastDoneDay !== undefined ? { lastDoneDay: fact.lastDoneDay } : {}) });
        // On an item you share, only when it was last done is news; the name and cadence may be older.
        if (it !== undefined && fact.lastDoneDay !== undefined) did(fact.lastDoneDay);
        // A how-to only they had, unless one was ever written here.
        if (it !== undefined && it.howto === undefined && fact.howto !== undefined && !told.has(itemId)) it.howto = fact.howto;
        break;
      case "stop":
        if (offer?.by.id === by.id) offers.delete(itemId);
        break;
      case "done":
        if (it !== undefined) checkins.set(`done|${by.id}|${id}`, { id, itemId, by, at, day: fact.day, done: true });
        did(fact.day);
        break;
      case "log":
        if (it !== undefined) checkins.set(`log|${by.id}|${fact.entryId}`, {
          id,
          itemId,
          by,
          at,
          day: fact.day,
          done: false,
          ...(fact.minutes !== undefined ? { minutes: fact.minutes } : {}),
          ...(fact.notes !== undefined ? { notes: fact.notes } : {}),
        });
        break;
      case "fix": {
        const key = `log|${by.id}|${fact.entryId}`;
        const c = checkins.get(key);
        if (it === undefined || c === undefined || c.itemId !== itemId) break;
        if (fact.day !== undefined) c.day = fact.day;
        if (fact.minutes !== undefined) c.minutes = fact.minutes;
        if (fact.notes !== undefined) c.notes = fact.notes;
        if (fact.removed === true) removed.add(key);
        else if (fact.removed === false) removed.delete(key);
        break;
      }
      case "rename":
        if (it !== undefined && later({ at, id }, named.get(itemId))) it.name = fact.name;
        if (offer !== undefined) offer.name = fact.name;
        break;
      case "cadence":
        if (it !== undefined && later({ at, id }, timed.get(itemId))) it.cadence = fact.cadence;
        if (offer !== undefined) offer.cadence = fact.cadence;
        break;
      case "howto":
        if (it !== undefined && later({ at, id }, told.get(itemId))) setHowto(it, fact.text);
        if (offer !== undefined) setHowto(offer, fact.text);
        break;
      case "undo":
        break; // applied above
    }
  }
  return {
    sharedCheckins: [...checkins].filter(([k]) => !removed.has(k)).map(([, c]) => c),
    sharedOffers: [...offers.values()].filter((o) => {
      const no = declined.get(o.itemId);
      return no === undefined || o.at > no; // or offered again since
    }),
  };
}

/** Story S3 (ADR-0060): the categories shared as a whole, and those of others joined. `nameNow` reads an
 * old category name as its current one. */
export function foldGroups(events: readonly CycleEvent[], nameNow: (category: string) => string): { sharedCategories: SharedCategory[]; joinedGroups: Record<string, string> } {
  const shared = new Map<string, string>();
  const joined = new Map<string, string>();
  for (const e of events) {
    // A backup's payloads aren't checked on import.
    const id: unknown = Reflect.get(e, "groupId");
    if (typeof id !== "string") continue;
    if (e.kind === "category-unshared") shared.delete(id);
    else if (e.kind === "category-shared" || e.kind === "group-joined") {
      const category: unknown = e.category;
      if (typeof category === "string" && category !== "") (e.kind === "category-shared" ? shared : joined).set(id, category);
    }
  }
  return {
    sharedCategories: [...shared].map(([id, category]) => ({ id, category: nameNow(category) })),
    joinedGroups: Object.fromEntries([...joined].map(([id, category]) => [id, nameNow(category)])),
  };
}

type ShareInput = { kind: "item-shared"; itemId: string; name: string; cadence: Cadence; lastDoneDay?: string; howto?: string; group?: SharedGroup };

/** What sharing an item puts in the log: how it is now. When it was last done goes only if that was you;
 * otherwise they already know. */
export function shareInput(it: ItemState, group?: SharedCategory): ShareInput {
  return {
    kind: "item-shared",
    itemId: it.id,
    name: it.name,
    cadence: it.cadence,
    ...(it.lastDoneDay !== undefined && it.lastDoneBy === undefined ? { lastDoneDay: it.lastDoneDay } : {}),
    ...howtoOf(it.howto),
    ...(group !== undefined ? { group: { id: group.id, name: group.category } } : {}),
  };
}

type TakenInput =
  | ShareInput
  | { kind: "item-added"; item: { id: string; name: string; category: string; cadence: Cadence } }
  | { kind: "item-howto"; itemId: string; text: string };

/** Taking an item given to you, in a category of yours; the how-to it came with is yours too. */
export function addInputs(i: { id: string; name: string; cadence: Cadence; howto?: string }, category: string): TakenInput[] {
  return [
    { kind: "item-added", item: { id: i.id, name: i.name, category, cadence: i.cadence } },
    ...(i.howto !== undefined ? [{ kind: "item-howto" as const, itemId: i.id, text: i.howto }] : []),
  ];
}

/** Yes to a shared item you didn't have. */
export function takeInputs(o: SharedOffer, category: string): TakenInput[] {
  const { itemId, name, cadence } = o;
  return [...addInputs({ id: itemId, name, cadence, ...howtoOf(o.howto) }, category), { kind: "item-shared", itemId, name, cadence }];
}

/** Story S3 (ADR-0060): what should follow from how things are now, however they got that way. An item in a
 * category you share is shared, unless you stopped it; and an item added to a category you said yes to
 * joins yours. Applied, there's nothing left to follow. */
export function shareFollowUps(
  state: Pick<State, "items" | "sharing" | "sharedOffers" | "sharedCategories" | "joinedGroups">
): TakenInput[] {
  if (state.sharing === undefined) return [];
  const mine = Object.values(state.items).flatMap((it) => {
    const group = state.sharedCategories.find((g) => g.category === it.category);
    return group !== undefined && !it.archived && it.shared !== true && it.shareStopped !== true ? [shareInput(it, group)] : [];
  });
  const theirs = state.sharedOffers.flatMap((o) => {
    const category = o.group !== undefined ? state.joinedGroups[o.group.id] : undefined;
    // One you already have still asks: saying yes changes its name and how often it's due.
    if (category === undefined || o.have === true) return [];
    return takeInputs(o, category);
  });
  return [...mine, ...theirs];
}
