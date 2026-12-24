import { isCommit } from "./postbuild";
import { foldSavedPosts } from "./savedpost";
import { cleanHowto } from "./howto";
import { addDoneDay, foldGroups, foldShared, setHowto } from "./shared";
import { sharingFrom } from "./sharesync";
import type { CycleEvent } from "./events";
import { compareEvents } from "./events";
import type { LogEntryState, State } from "./types";
import { emptyState } from "./types";
import { dayKey } from "./time";
import { isWebLink } from "./checkin";
import { buildCategories, currentName, type CategoryEvent } from "./categories";
import { parseSite, sitesFrom } from "./site";

/** Fold an event *set* into state (ADR-0003). Deduplicates by event id, sorts
 * by (at, id), applies retractions, then folds — so the result depends only on
 * the set of events, never on arrival order. Unknown kinds are counted and
 * skipped, never an error (an older reducer must not corrupt newer data). */
/** The events that count: deduplicated by id (sync merges are unions; the same
 * event may arrive twice), with retracted events and the retractions themselves
 * removed, sorted by (at, id). Shared by `reduce` and `deriveVisits`, so both
 * read the same set. */
export function liveEvents(events: readonly CycleEvent[]): CycleEvent[] {
  const byId = new Map<string, CycleEvent>();
  for (const e of events) {
    if (!byId.has(e.id)) byId.set(e.id, e);
  }

  // Retractions apply to the whole set regardless of relative timestamps —
  // an undo is valid even if a clock skewed it "before" its target.
  const retracted = new Set<string>();
  for (const e of byId.values()) {
    if (e.kind === "event-retracted") retracted.add(e.targetEventId);
  }

  return [...byId.values()]
    .filter((e) => !retracted.has(e.id) && e.kind !== "event-retracted")
    .sort(compareEvents);
}

/** Fold an event *set* into state (ADR-0003). Deduplicates by event id, sorts
 * by (at, id), applies retractions, then folds — so the result depends only on
 * the set of events, never on arrival order. Unknown kinds are counted and
 * skipped, never an error (an older reducer must not corrupt newer data). */
export function reduce(events: readonly CycleEvent[]): State {
  const ordered = liveEvents(events);

  const state = emptyState();
  const impressionsSeen = new Set<string>();
  const bumpsSeen = new Set<string>();
  const dismissalsSeen = new Set<string>();
  const entriesById = new Map<string, LogEntryState>();
  /** Story T2: ids of entries a correction has marked removed (the last `removed` patch wins). */
  const removed = new Set<string>();
  const unknownKinds = new Set<string>();
  const categoryEvents: CategoryEvent[] = [];
  const sharingSets: { repo?: unknown; person?: unknown; name?: unknown }[] = [];
  const siteSets: { repo: unknown; author?: unknown; slot?: unknown }[] = [];

  for (const e of ordered) {
    switch (e.kind) {
      case "item-added": {
        const s = e.item;
        // Two devices of one person can each add an item someone shared (S3): the first stands.
        if (state.items[s.id] !== undefined) break;
        // `?? []` also covers a pre-widening bvSource that predates `steps`.
        const firstStep = (s.bvSource?.steps ?? [])[0]?.nodeId;
        state.items[s.id] = {
          id: s.id,
          name: s.name,
          category: s.category,
          cadence: s.cadence,
          held: false,
          archived: false,
          ...(s.subCategory !== undefined ? { subCategory: s.subCategory } : {}),
          ...(s.bvSource !== undefined
            ? {
                bvSource: s.bvSource,
                ...(firstStep !== undefined
                  ? { currentNodeId: firstStep }
                  : {}),
              }
            : {}),
        };
        break;
      }
      case "item-renamed": {
        const it = state.items[e.itemId];
        if (it) it.name = e.name;
        break;
      }
      case "item-recategorized": {
        const it = state.items[e.itemId];
        if (it) {
          it.category = e.category;
          if (e.subCategory !== undefined) it.subCategory = e.subCategory;
          else delete it.subCategory;
        }
        break;
      }
      case "cadence-changed": {
        const it = state.items[e.itemId];
        if (it) it.cadence = e.cadence;
        break;
      }
      case "item-howto": {
        const it = state.items[e.itemId];
        const text = cleanHowto(e.text);
        if (it && text !== undefined) setHowto(it, text);
        break;
      }
      case "item-archived": {
        const it = state.items[e.itemId];
        if (it) it.archived = true;
        break;
      }
      case "item-unarchived": {
        const it = state.items[e.itemId];
        if (it) it.archived = false;
        break;
      }
      case "item-held": {
        const it = state.items[e.itemId];
        if (it) it.held = true;
        break;
      }
      case "item-released": {
        const it = state.items[e.itemId];
        if (it) it.held = false;
        break;
      }
      case "item-started": {
        const it = state.items[e.itemId];
        if (it) it.startedAt = e.at;
        break;
      }
      case "item-done": {
        const it = state.items[e.itemId];
        if (it) {
          const day = e.effectiveDate ?? dayKey(new Date(e.at));
          addDoneDay(it, day);
          if (it.lastDoneDay === undefined || day > it.lastDoneDay) {
            it.lastDoneDay = day;
          }
          delete it.startedAt; // a done closes any open start
        }
        break;
      }
      case "priority-bumped": {
        const key = `${e.itemId}|${e.forDate}`;
        if (!bumpsSeen.has(key)) {
          bumpsSeen.add(key);
          state.bumps.push({ itemId: e.itemId, forDate: e.forDate });
        }
        break;
      }
      case "dismissed-today": {
        const key = `${e.itemId}|${e.date}`;
        if (!dismissalsSeen.has(key)) {
          dismissalsSeen.add(key);
          state.dismissals.push({ itemId: e.itemId, date: e.date });
        }
        break;
      }
      case "time-logged": {
        const entry: LogEntryState = {
          id: e.entryId,
          eventId: e.id,
          at: e.at,
          category: e.category,
          effectiveDay: e.effectiveDate ?? dayKey(new Date(e.at)),
          ...(e.subCategory !== undefined ? { subCategory: e.subCategory } : {}),
          ...(e.tags !== undefined && e.tags.length > 0 ? { tags: e.tags } : {}),
          ...(e.itemId !== undefined ? { itemId: e.itemId } : {}),
          ...(e.nodeId !== undefined ? { nodeId: e.nodeId } : {}),
          ...(e.minutes !== undefined ? { minutes: e.minutes } : {}),
          ...(e.reps !== undefined ? { reps: e.reps } : {}),
          ...(e.notes !== undefined ? { notes: e.notes } : {}),
          ...(e.link !== undefined ? { link: e.link } : {}),
        };
        entriesById.set(entry.id, entry);
        break;
      }
      case "log-corrected": {
        const entry = entriesById.get(e.targetEntryId);
        if (entry) {
          const p = e.patch;
          // ADR-0029: keep the first value a correction replaced, for "1h00 (was 3h00)".
          const was = { ...entry.was };
          if (p.minutes !== undefined && p.minutes !== entry.minutes && !("minutes" in was) && entry.minutes !== undefined)
            was.minutes = entry.minutes;
          if (p.effectiveDate !== undefined && p.effectiveDate !== entry.effectiveDay && !("effectiveDay" in was))
            was.effectiveDay = entry.effectiveDay;
          if (p.category !== undefined && p.category !== entry.category && !("category" in was)) was.category = entry.category;
          if (Object.keys(was).length > 0) entry.was = was;
          if (p.category !== undefined) entry.category = p.category;
          if (p.subCategory !== undefined) entry.subCategory = p.subCategory;
          if (p.tags !== undefined) {
            if (p.tags.length > 0) entry.tags = p.tags;
            else delete entry.tags;
          }
          if (p.nodeId !== undefined) entry.nodeId = p.nodeId;
          if (p.removed !== undefined) {
            if (p.removed) removed.add(entry.id);
            else removed.delete(entry.id);
          }
          if (p.minutes !== undefined) entry.minutes = p.minutes;
          if (p.reps !== undefined) entry.reps = p.reps;
          if (p.notes !== undefined) entry.notes = p.notes;
          if (p.link !== undefined) entry.link = p.link;
          if (p.effectiveDate !== undefined) entry.effectiveDay = p.effectiveDate;
          // A value corrected back to what it was has no trail left.
          if (entry.was !== undefined) {
            if (entry.was.minutes === entry.minutes) delete entry.was.minutes;
            if (entry.was.effectiveDay === entry.effectiveDay) delete entry.was.effectiveDay;
            if (entry.was.category === entry.category) delete entry.was.category;
            if (Object.keys(entry.was).length === 0) delete entry.was;
          }
        }
        break;
      }
      case "impression-shown": {
        const key = `${e.itemId}|${e.date}`;
        if (!impressionsSeen.has(key)) {
          impressionsSeen.add(key);
          state.impressions.push({ itemId: e.itemId, date: e.date });
        }
        break;
      }
      case "bv-node-advanced": {
        const it = state.items[e.itemId];
        if (it) it.currentNodeId = e.nodeId;
        break;
      }
      case "loop-step-set": {
        // Payloads are only envelope-checked on import, so a malformed one is skipped here. Only a
        // step of the item's own show, and a web address (ADR-0017), can be looped.
        const it = state.items[e.itemId];
        const nodeId: unknown = e.nodeId;
        const playerUrl: unknown = e.playerUrl;
        if (
          it &&
          typeof nodeId === "string" &&
          typeof playerUrl === "string" &&
          isWebLink(playerUrl) &&
          (it.bvSource?.steps ?? []).some((s) => s.nodeId === nodeId)
        ) {
          it.loop = { nodeId, playerUrl };
        }
        break;
      }
      case "loop-step-cleared": {
        const it = state.items[e.itemId];
        if (it) delete it.loop;
        break;
      }
      case "category-placed":
      case "category-labeled":
      case "category-renamed":
      case "category-researched":
        categoryEvents.push(e);
        break;
      case "post-published": {
        // Story W2 (ADR-0042): kept if it's well formed; a folder already recorded is the same post.
        const dir: unknown = e.dir;
        const title: unknown = e.title;
        const item: unknown = e.item;
        const entryId: unknown = e.entryId;
        // ADR-0049: about an item, or else about a category.
        const itemId: unknown = e.itemId;
        const category: unknown = e.category;
        const about = typeof itemId === "string" ? { itemId } : typeof category === "string" ? { category } : undefined;
        if (
          about !== undefined &&
          typeof dir === "string" &&
          /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dir) &&
          typeof title === "string" &&
          typeof item === "string" &&
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item) &&
          !state.posts.some((p) => p.dir === dir)
        ) {
          const commit: unknown = e.commit;
          state.posts.push({
            ...about,
            dir,
            title,
            item,
            at: e.at,
            ...(typeof entryId === "string" ? { entryId } : {}),
            ...(isCommit(commit) ? { commit } : {}),
            ...(typeof e.site === "string" && parseSite(e.site) !== undefined ? { site: e.site } : {}),
          });
        }
        break;
      }
      case "post-saved":
      case "post-deleted":
        break; // folded together below (ADR-0051)
      case "sharing-set":
        sharingSets.push(e);
        break;
      case "item-shared":
      case "item-unshared":
      case "share-declined":
      case "shared-received":
      case "category-shared":
      case "category-unshared":
      case "group-joined":
        break; // folded together below (ADR-0059)
      case "item-private":
      case "category-private":
        break; // read by privacyOf (ADR-0080)
      case "site-set": {
        const repo: unknown = e.repo;
        siteSets.push({ repo, author: e.author, slot: e.slot });
        break;
      }
      case "event-retracted":
        break; // filtered out above; case kept for switch exhaustiveness
      default: {
        // Statically unreachable for known kinds; a *runtime* event from a
        // newer app version lands here — preserved in the log, skipped here.
        // cast (any-registry): statically unreachable (every known kind is handled, so `e` is
        // never here); at runtime it's an event from a newer version, whose `kind` the bundle and
        // store validated as a string.
        unknownKinds.add((e as { kind: string }).kind);
      }
    }
  }

  const all = [...entriesById.values()];
  state.logEntries = all.filter((x) => !removed.has(x.id));
  state.removedEntries = all.filter((x) => removed.has(x.id));
  // Renames are aliases: everything reads an old category name as the current one (ADR-0025).
  state.categories = buildCategories(categoryEvents);
  const { savedPosts, droppedPostPhotos } = foldSavedPosts(ordered);
  state.savedPosts = savedPosts;
  state.droppedPostPhotos = droppedPostPhotos;
  // ADR-0059: after your own events, since what someone did may be older than your accepting it.
  const sharing = sharingFrom(sharingSets);
  const { sharedCheckins, sharedOffers } = foldShared(ordered, state.items, sharing?.me.id);
  state.sharedCheckins = sharedCheckins;
  state.sharedOffers = sharedOffers;
  if (sharing !== undefined) state.sharing = sharing;
  const { sharedCategories, joinedGroups } = foldGroups(ordered, (c) => currentName(state.categories, c));
  state.sharedCategories = sharedCategories;
  state.joinedGroups = joinedGroups;
  // ADR-0055: your sites; `site` and `postAuthor` are the first's, for what has only one.
  state.sites = sitesFrom(siteSets);
  const first = state.sites[0];
  if (first !== undefined) state.site = first.site;
  if (first?.author !== undefined) state.postAuthor = first.author;
  if (Object.keys(state.categories.alias).length > 0) {
    for (const it of Object.values(state.items)) it.category = currentName(state.categories, it.category);
    for (const l of [...state.logEntries, ...state.removedEntries]) l.category = currentName(state.categories, l.category);
  }
  state.unknownEventKinds = [...unknownKinds].sort();
  return state;
}
