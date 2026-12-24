import type { SharedEvent } from "./shared";
import type { Cadence, ItemSeed } from "./types";

/** Common envelope: `id` is globally unique (dedupe key for sync merges),
 * `at` is a UTC ISO timestamp (total order with `id` as tiebreak), `v` is the
 * per-event schema version. Events are append-only and never edited — undo is
 * an `event-retracted` event, corrections are `log-corrected` events. */
interface EventBase {
  id: string;
  at: string;
  v: 1;
}

export type CycleEvent = EventBase &
  (
    | { kind: "item-added"; item: ItemSeed }
    | { kind: "item-renamed"; itemId: string; name: string }
    | {
        kind: "item-recategorized";
        itemId: string;
        category: string;
        subCategory?: string;
      }
    /** The promote/demote flow — first-class, per ADR-0003. */
    | { kind: "cadence-changed"; itemId: string; cadence: Cadence }
    /** Story S4 (ADR-0063): how it's done, in a few words; "" takes it away. */
    | { kind: "item-howto"; itemId: string; text: string }
    | { kind: "item-archived"; itemId: string }
    | { kind: "item-unarchived"; itemId: string }
    | { kind: "item-held"; itemId: string }
    | { kind: "item-released"; itemId: string }
    | {
        kind: "item-started";
        itemId: string;
        /** "opened": recorded by opening the item's page, not by pressing
         * Start (ADR-0022). Absent means an explicit start. */
        via?: "opened";
      }
    /** `effectiveDate` ("YYYY-MM-DD") supports retroactive marking; defaults
     * to the local day of `at`. */
    | { kind: "item-done"; itemId: string; effectiveDate?: string }
    | { kind: "priority-bumped"; itemId: string; forDate: string }
    | { kind: "dismissed-today"; itemId: string; date: string }
    | {
        kind: "time-logged";
        entryId: string;
        category: string;
        subCategory?: string;
        /** Extra lenses beyond the one category — a bale-bucking entry is
         * `exercise` (what the balance board weighs) tagged "farm work"
         * (what tag rollups slice by). Empty arrays normalize to absent. */
        tags?: string[];
        itemId?: string;
        /** A branching-video check-in: the step (node) this entry documents,
         * so per-step progress links group under their step (ADR-0004).
         * Absent for an ordinary time log. */
        nodeId?: string;
        effectiveDate?: string;
        minutes?: number;
        reps?: number;
        notes?: string;
        link?: string;
        /** "done": logged by a Done (story T1, ADR-0028), so it isn't a visit of its own. Absent for
         * Log time… and check-ins. */
        via?: "done";
      }
    | {
        kind: "log-corrected";
        targetEntryId: string;
        patch: Partial<{
          category: string;
          subCategory: string;
          /** Replaces the whole tag list; `[]` clears it. */
          tags: string[];
          nodeId: string;
          minutes: number;
          reps: number;
          notes: string;
          link: string;
          effectiveDate: string;
          /** Story T2 (ADR-0029): `true` removes the entry (it stays listed, struck through, and
           * counts in no sum); `false` puts it back. A correction, not a retraction, so it can be
           * put back. */
          removed: boolean;
        }>;
      }
    | { kind: "event-retracted"; targetEventId: string }
    | { kind: "impression-shown"; itemId: string; date: string }
    | { kind: "bv-node-advanced"; itemId: string; nodeId: string }
    /** Story C2 (ADR-0023): starting this time-option opens `nodeId` looping, in the show played
     * at `playerUrl` (the show's branching-video player link, pasted once). A later one replaces
     * it; `loop-step-cleared` ends it. */
    | { kind: "loop-step-set"; itemId: string; nodeId: string; playerUrl: string }
    | { kind: "loop-step-cleared"; itemId: string }
    /** Story B2 (ADR-0025): events about category *names*. A placement with no `parent` makes the
     * category top level; a label left out clears it; a rename is an alias (old events keep the
     * old name and are read as the new one). */
    | { kind: "category-placed"; category: string; parent?: string }
    | { kind: "category-labeled"; category: string; label?: "skill" | "effort" }
    | { kind: "category-renamed"; from: string; to: string }
    /** ADR-0068: where the research on an effort is, a site made with research-kit. Left out, it's
     * taken off. The last one wins. */
    | { kind: "category-researched"; category: string; url?: string }
    /** Story W1 (ADR-0035): your public site's repo, by its GitHub address. Left out, there's no
     * site. The last one wins. */
    | /** ADR-0055: `slot` names one of your sites; without it, the first. */
      { kind: "site-set"; repo?: string; author?: string; slot?: string }
    /** Story W2 (ADR-0042): a post on the public site, recorded once the person says it's committed.
     * `dir` is its folder under `posts/`, `item` its item slug on the site; `entryId` is the check-in
     * it was made from, if any. */
    | /** `itemId`, or (ADR-0049) `category` for a post about time logged on a category itself. */
      { kind: "post-published"; itemId?: string; category?: string; dir: string; title: string; item: string; entryId?: string;
        /** The saved post it was (ADR-0051), which publishing ends. */
        postId?: string;
        /** Story W11 (ADR-0046): the commit cycle-in made with this device's key. */
        commit?: string;
        /** Story W20 (ADR-0055): the site's repo address; without it, the first site. */
        site?: string }
    /** Story W10 (ADR-0051): a post kept for later, or never published. Saved again, it has the same
     * `postId`, and the latest is the post. Photos are ids: the pictures are never in the log. */
    | {
        kind: "post-saved";
        postId: string;
        itemId?: string;
        category?: string;
        entryId?: string;
        title: string;
        tags: string[];
        video?: string;
        notes: string;
        photos: { id: string; alt: string }[];
        /** Story W20 (ADR-0055): the site picked for it; without it, the item's last or the first. */
        site?: string;
      }
    | { kind: "post-deleted"; postId: string }
    /** Story S2 (ADR-0059): this item is shared from now on. It keeps what the other person is first
     * told, as it was then. `lastDoneDay` is left out when accepting one, since they already know. */
    /** Story S2 (ADR-0058): the private repo shared items go through, and who you are in it. The last
     * wins; without a repo, sharing is off. */
    | { kind: "sharing-set"; repo?: string; person?: string; name?: string }
    | { kind: "item-shared"; itemId: string; name: string; cadence: Cadence; lastDoneDay?: string;
        /** Story S4 (ADR-0063): its how-to then, if it had one. */
        howto?: string;
        /** Story S3 (ADR-0060): the shared category it went with, and that category's name then. */
        group?: { id: string; name: string } }
    /** Story S3 (ADR-0060): this category is shared as a whole, so an item put in it later is too. */
    | { kind: "category-shared"; category: string; groupId: string }
    | { kind: "category-unshared"; groupId: string }
    /** Yes to all of a category someone shared: its items go in `category` of yours, later ones too. */
    | { kind: "group-joined"; groupId: string; category: string }
    | { kind: "item-unshared"; itemId: string }
    /** No to an item someone shared. Accepting is an `item-added` with their item's id, and an
     * `item-shared`, so your check-ins go to them too. */
    | { kind: "share-declined"; itemId: string }
    /** Story S2 (ADR-0058): something someone else said about a shared item. */
    | { kind: "shared-received"; shared: SharedEvent }
    /** Story J2 (ADR-0080): kept out of demo mode. The last one wins; a category's covers what's under it. */
    | { kind: "item-private"; itemId: string; private: boolean }
    | { kind: "category-private"; category: string; private: boolean }
  );

/** Deterministic total order: primary `at` (ISO strings sort chronologically),
 * tiebreak `id`. The reducer sorts internally, so it is a function of the
 * event *set* — any permutation folds to the same state. */
export function compareEvents(a: CycleEvent, b: CycleEvent): number {
  if (a.at !== b.at) return a.at < b.at ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}
