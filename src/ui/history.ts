import type { Period, PeriodBucket } from "../core/rollup";
import { PERIODS, minutesSeries, periodKey } from "../core/rollup";
import type { Weekday } from "../core/time";
import { dayKey, fromDayKey } from "../core/time";
import type { CheckinShows, VisitSpan } from "../core/checkin";
import { checkinShows } from "../core/checkin";
import type { ItemChange, ItemRow } from "../core/itemlog";
import { foldedEntryIds } from "../core/itemlog";
import type { LogEntryState, State } from "../core/types";
import { cadenceLabel, catColor, checkinHtml, esc, fmtDay, fmtMin, fmtTimeOfDay, sameName, wasHtml } from "./format";

/** Story T4: which rows History's list shows. */
export type HistKind = "all" | "time" | "items";

/** The history view: minutes over the last N days/weeks/months/years as
 * stacked columns, switchable between all categories, one category by
 * sub-category, or one tag by category — plus breakdown panels and the raw
 * entries table (the chart's non-color, non-hover twin). Everything here
 * builds strings from derived state; app.ts owns the DOM and events. */


const NO_SUB = "(no sub-category)";

const RANGE: Record<Period, { count: number; label: string }> = {
  day: { count: 14, label: "last 14 days" },
  week: { count: 12, label: "last 12 weeks" },
  month: { count: 12, label: "last 12 months" },
  year: { count: 5, label: "last 5 years" },
};

/** Story T4 (ADR-0033): a change to an item, listed beside time entries. */
interface ItemTableRow {
  kind: "item";
  /** The change's own event (a Done's `item-done`). */
  eventId: string;
  day: string;
  /** When it happened, for the time of day (Ryan's phone run, UAT finding 12). */
  at: string;
  itemId: string;
  /** Whether the item still exists, so its name can link to its page. */
  linked: boolean;
  name: string;
  category: string;
  change: ItemChange;
}

type TableRow = TimeTableRow | ItemTableRow;

interface TimeTableRow {
  kind: "time";
  entryId: string;
  day: string;
  /** When it was logged, for the time of day. */
  at: string;
  /** What happened: time logged, or a check-in (one with a link or a note, or no minutes). */
  happened: "Time logged" | "Check-in";
  /** The time-option the entry was logged against, when it still exists. */
  item?: string;
  /** Its id, for the link to its page (story T2), archived and finished items included. */
  itemId?: string;
  /** Story T2 (ADR-0029): removed (listed struck through, with Put back), and the trail. */
  removed: boolean;
  was?: { minutes?: number; effectiveDay?: string; category?: string };
  /** Its step, for a check-in on a branching-video step ("step 2 · Bowing"). */
  step?: string;
  /** What the entry is: its link, note, both, or its time (story C5). */
  shows: CheckinShows;
  category: string;
  subCategory?: string;
  tags: readonly string[];
  minutes?: number;
}

export interface HistoryModel {
  period: Period;
  /** "all" | "cat:<category>" | "tag:<tag>" */
  focus: string;
  rangeLabel: string;
  buckets: PeriodBucket[];
  /** Series names in legend/stack order (alphabetical, like the board). */
  names: string[];
  colorOf: (name: string) => string;
  /** Focus-filtered entries within the charted range, for the breakdowns. */
  inRange: LogEntryState[];
  cats: string[];
  tags: string[];
  rows: TableRow[];
  totalEntries: number;
  /** Story T4: Everything, Time only or Item changes. */
  kind: HistKind;
  /** Story T5 (ADR-0047): the Entries gear menu is open. */
  menuOpen?: boolean;
  /** ADR-0070: Edit… shows on each time and Done row, chosen from the gear menu (Fix entries…). */
  fixing?: boolean;
  /** ADR-0070: the edit box open under a row (`rowKey`), built by app.ts. */
  editing?: { row: string; form: string };
  /** Story W12: Create post… shows on each row, chosen from the gear menu. */
  posting?: boolean;
  /** Story W12: the post being written, under the row it's about (`rowKey`). It opens there, and the
   * rows keep their size, so it's on the screen without scrolling (UAT finding 34). */
  writing?: { row: string; form: string };
  /** Story T8: set on a category's focus page, whose history this is. */
  of?: string;
}

export function historyModel(
  state: State,
  cats: readonly string[],
  period: Period,
  focus: string,
  now: Date,
  weekStartsOn: Weekday = 1,
  /** Each item's visits (`deriveVisits`), so a bare check-in can show the range it closed. */
  visits: ReadonlyMap<string, readonly VisitSpan[]> = new Map(),
  /** Story T2: list every entry in the range, not only the 15 most recent. */
  showAll = false,
  /** Story T4: which rows the list shows. */
  kind: HistKind = "all",
  /** Story T4 (ADR-0033): `itemHistory(events, state)`, the item changes to list. */
  itemRows: readonly ItemRow[] = [],
  /** Story T8: a focus page's history: only these categories, and all of it, whatever the range. */
  within?: ReadonlySet<string>
): HistoryModel {
  const tags = [
    ...new Set(state.logEntries.flatMap((e) => e.tags ?? [])),
  ].sort();

  let names: string[];
  let colorOf: (name: string) => string;
  let groupBy: (e: LogEntryState) => string | undefined;
  if (within !== undefined) {
    names = [...cats];
    colorOf = (n) => catColor(n, cats);
    groupBy = (e) => (within.has(e.category) ? e.category : undefined);
  } else if (focus.startsWith("cat:")) {
    const cat = focus.slice(4);
    names = [
      ...new Set(
        state.logEntries
          .filter((e) => e.category === cat)
          .map((e) => e.subCategory ?? NO_SUB)
      ),
    ].sort();
    const subNames = names;
    colorOf = (n) => catColor(n, subNames);
    groupBy = (e) =>
      e.category === cat ? (e.subCategory ?? NO_SUB) : undefined;
  } else if (focus.startsWith("tag:")) {
    const tag = focus.slice(4);
    names = [...cats];
    colorOf = (n) => catColor(n, cats);
    groupBy = (e) => ((e.tags ?? []).includes(tag) ? e.category : undefined);
  } else {
    names = [...cats];
    colorOf = (n) => catColor(n, cats);
    groupBy = (e) => e.category;
  }

  const { count, label } = RANGE[period];
  const buckets = minutesSeries(
    state.logEntries,
    period,
    count,
    now,
    groupBy,
    weekStartsOn
  );
  const keys = new Set(buckets.map((b) => b.key));
  const listedDay = (day: string): boolean =>
    within !== undefined || keys.has(periodKey(period, fromDayKey(day), weekStartsOn));
  const inRange = state.logEntries.filter((e) => listedDay(e.effectiveDay) && groupBy(e) !== undefined);

  // Story T2 (ADR-0029): removed entries are listed too (struck through), but never summed.
  const removedIds = new Set(state.removedEntries.map((e) => e.id));
  const removedInRange = state.removedEntries.filter(
    (e) => listedDay(e.effectiveDay) && groupBy(e) !== undefined
  );
  const inFocus = (category: string): boolean =>
    within !== undefined ? within.has(category) : !focus.startsWith("cat:") || category === focus.slice(4);
  // Story T4 (ADR-0033): under Everything, a Done's own log is part of its Done row, not a row too.
  const folded = kind === "all" ? foldedEntryIds(itemRows) : new Set<string>();
  const timeListed =
    kind === "items" ? [] : [...inRange, ...removedInRange].filter((e) => !folded.has(e.id));
  const itemListed =
    kind === "time" || (within === undefined && focus.startsWith("tag:"))
      ? []
      : itemRows.filter(
          (r) =>
            listedDay(r.day) &&
            // A move shows under both categories: the one it left and the one it went to.
            (inFocus(r.category) || (r.change.kind === "moved" && inFocus(r.change.from)))
        );
  const listed: { day: string; at: string; row: () => TableRow }[] = [
    ...timeListed.map((e) => ({ day: e.effectiveDay, at: e.at, row: () => timeRow(e) })),
    ...itemListed.map((r) => ({
      day: r.day,
      at: r.at,
      row: (): TableRow => ({
        kind: "item",
        eventId: r.eventId,
        day: r.day,
        at: r.at,
        itemId: r.itemId,
        linked: state.items[r.itemId] !== undefined,
        name: r.name,
        category: r.category,
        change: r.change,
      }),
    })),
  ];
  const rows = listed
    .sort((a, b) => (a.day !== b.day ? (a.day < b.day ? 1 : -1) : a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .slice(0, showAll ? undefined : 15)
    .map((x) => x.row());

  function timeRow(e: LogEntryState): TableRow {
    const item = e.itemId !== undefined ? state.items[e.itemId] : undefined;
    const stepIndex =
      e.nodeId !== undefined
        ? (item?.bvSource?.steps.findIndex((st) => st.nodeId === e.nodeId) ?? -1)
        : -1;
    const step = item?.bvSource?.steps[stepIndex];
    const shows = checkinShows(e, (e.itemId !== undefined ? visits.get(e.itemId) : undefined) ?? []);
    return {
      kind: "time",
      entryId: e.id,
      removed: removedIds.has(e.id),
      ...(e.was !== undefined ? { was: e.was } : {}),
      ...(e.itemId !== undefined && item !== undefined ? { itemId: e.itemId } : {}),
      day: e.effectiveDay,
      at: e.at,
      happened: e.link !== undefined || e.notes !== undefined || e.minutes === undefined ? "Check-in" : "Time logged",
      category: e.category,
      tags: e.tags ?? [],
      shows,
      ...(item !== undefined ? { item: item.name } : {}),
      ...(step !== undefined ? { step: `step ${String(stepIndex + 1)} · ${step.title}` } : {}),
      ...(e.subCategory !== undefined ? { subCategory: e.subCategory } : {}),
      ...(e.minutes !== undefined ? { minutes: e.minutes } : {}),
    };
  }

  return {
    period,
    focus,
    rangeLabel: label,
    buckets,
    names,
    colorOf,
    inRange,
    cats: [...cats],
    tags,
    rows,
    totalEntries: listed.length,
    kind,
  };
}

// ── labels ─────────────────────────────────────────────────────────────────

function bucketLabel(period: Period, start: Date, first: boolean): string {
  switch (period) {
    case "day":
    case "week":
      return start.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    case "month":
      return first || start.getMonth() === 0
        ? start.toLocaleDateString(undefined, {
            month: "short",
            year: "2-digit",
          })
        : start.toLocaleDateString(undefined, { month: "short" });
    case "year":
      return String(start.getFullYear());
  }
}

function chartTitle(m: HistoryModel): string {
  if (m.focus.startsWith("cat:"))
    return `Minutes logged — ${m.focus.slice(4)}, by sub-category`;
  if (m.focus.startsWith("tag:"))
    return `Minutes logged — tag “${m.focus.slice(4)}”, by category`;
  return "Minutes logged, by category";
}

function rangePhrase(m: HistoryModel): string {
  return `the ${m.rangeLabel}`;
}

function bucketTotal(b: PeriodBucket): number {
  return Object.values(b.minutes).reduce((a, v) => a + v, 0);
}

// ── page sections ──────────────────────────────────────────────────────────

function filtersHtml(m: HistoryModel): string {
  const segs = PERIODS.map(
    (p) =>
      `<button data-action="hist-gran" data-g="${p}" aria-pressed="${String(p === m.period)}">${p.charAt(0).toUpperCase()}${p.slice(1)}</button>`
  ).join("");
  const opt = (value: string, label: string): string =>
    `<option value="${esc(value)}"${value === m.focus ? " selected" : ""}>${esc(label)}</option>`;
  const opts = [
    opt("all", "all categories"),
    ...m.cats.map((c) => opt(`cat:${c}`, `category: ${c}`)),
    ...m.tags.map((t) => opt(`tag:${t}`, `tag: ${t}`)),
  ].join("");
  return `
    <div class="filters" role="group" aria-label="History filters">
      <div class="segctl" role="group" aria-label="Bucket size">${segs}</div>
      <label>show <select id="hist-focus">${opts}</select></label>
      <span class="range">${esc(m.rangeLabel)}</span>
    </div>`;
}

function tilesHtml(m: HistoryModel): string {
  const last = m.buckets.at(-1);
  const prev = m.buckets.at(-2);
  const cur = last !== undefined ? bucketTotal(last) : 0;
  const pre = prev !== undefined ? bucketTotal(prev) : 0;
  const periodName = {
    day: "Today",
    week: "This week",
    month: "This month",
    year: "This year",
  }[m.period];
  const prevName = {
    day: "yesterday",
    week: "last week",
    month: "last month",
    year: "last year",
  }[m.period];
  const diff = cur - pre;
  const totals: Record<string, number> = {};
  for (const b of m.buckets) {
    for (const [k, v] of Object.entries(b.minutes)) totals[k] = (totals[k] ?? 0) + v;
  }
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  const topLabel = m.focus.startsWith("cat:") ? "Top sub-category" : "Top category";
  const topBody = top
    ? `<div class="v"><span class="dot" style="background:${m.colorOf(top[0])}"></span>${esc(top[0])}</div>
       <div class="d">${fmtMin(top[1])} in range</div>`
    : `<div class="v">—</div><div class="d">nothing in range</div>`;
  return `
    <div class="tiles">
      <div class="tile">
        <div class="micro">${esc(periodName)}</div>
        <div class="v">${fmtMin(cur)}</div>
        <div class="d">${diff >= 0 ? "+" : "−"}${fmtMin(Math.abs(diff))} vs ${esc(prevName)}</div>
      </div>
      <div class="tile">
        <div class="micro">${esc(topLabel)}</div>
        ${topBody}
      </div>
      <div class="tile">
        <div class="micro">Entries logged</div>
        <div class="v">${String(m.totalEntries)}</div>
        <div class="d">${esc(m.rangeLabel)}</div>
      </div>
    </div>`;
}

function legendHtml(m: HistoryModel): string {
  return m.names
    .map(
      (n) =>
        `<span><span class="dot" style="background:${m.colorOf(n)}"></span>${esc(n)}</span>`
    )
    .join("");
}

function brkBarHtml(width: number, color: string): string {
  return `
    <div class="track"><div class="fill" style="width:${String(width)}%; background:${color}"></div></div>`;
}

function byCategoryHtml(m: HistoryModel): string {
  const catFocus = m.focus.startsWith("cat:");
  const totals = new Map<string, { total: number; subs: Map<string, number> }>();
  for (const e of m.inRange) {
    const key = catFocus ? (e.subCategory ?? NO_SUB) : e.category;
    const row = totals.get(key) ?? { total: 0, subs: new Map<string, number>() };
    row.total += e.minutes ?? 0;
    if (!catFocus) {
      const s = e.subCategory ?? NO_SUB;
      row.subs.set(s, (row.subs.get(s) ?? 0) + (e.minutes ?? 0));
    }
    totals.set(key, row);
  }
  const rows = [...totals.entries()].sort((a, b) => b[1].total - a[1].total);
  const max = Math.max(...rows.map(([, v]) => v.total), 1);
  const items = rows
    .map(([name, v]) => {
      const subs =
        v.subs.size > 0
          ? `<ul class="subs">${[...v.subs.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(
                ([s, min]) =>
                  `<li><span>${esc(s)}</span><span class="min mono">${fmtMin(min)}</span></li>`
              )
              .join("")}</ul>`
          : "";
      return `
        <li>
          <div class="head">
            <span class="dot" style="background:${m.colorOf(name)}"></span>
            <span class="name">${esc(name)}</span>
            <span class="min mono">${fmtMin(v.total)}</span>
          </div>
          ${brkBarHtml((v.total / max) * 100, m.colorOf(name))}
          ${subs}
        </li>`;
    })
    .join("");
  const cap = catFocus
    ? `Sub-categories of ${esc(m.focus.slice(4))} over ${esc(rangePhrase(m))}.`
    : `Minutes over ${esc(rangePhrase(m))}, with sub-categories underneath.`;
  return `
    <section class="panel" style="border-top-color: var(--ink-3)">
      <h2>By category</h2>
      <p class="cap">${cap}</p>
      <ul class="brk">${items !== "" ? items : "<li>Nothing logged in this range.</li>"}</ul>
    </section>`;
}

function byTagHtml(m: HistoryModel): string {
  const totals = new Map<string, { total: number; count: number }>();
  for (const e of m.inRange) {
    for (const t of e.tags ?? []) {
      const row = totals.get(t) ?? { total: 0, count: 0 };
      row.total += e.minutes ?? 0;
      row.count += 1;
      totals.set(t, row);
    }
  }
  const rows = [...totals.entries()].sort((a, b) => b[1].total - a[1].total);
  const max = Math.max(...rows.map(([, v]) => v.total), 1);
  const items = rows
    .map(
      ([name, v]) => `
        <li>
          <div class="head">
            <span class="chip tag">${esc(name)}</span>
            <span class="min mono">${fmtMin(v.total)} · ${String(v.count)} ${v.count === 1 ? "entry" : "entries"}</span>
          </div>
          ${brkBarHtml((v.total / max) * 100, "var(--ink-3)")}
        </li>`
    )
    .join("");
  // Design pass (2026-12-22): with no tags, one line rather than a panel explaining tags.
  if (items === "")
    return `
    <section class="panel bytag-none" style="border-top-color: var(--ink-3)">
      <h2>By tag</h2>
      <p class="cap">No tagged entries in this range.</p>
    </section>`;
  return `
    <section class="panel" style="border-top-color: var(--ink-3)">
      <h2>By tag</h2>
      <p class="cap">An entry counts once in its category; tags are extra lenses, so tag
      totals can overlap each other and the category totals.</p>
      <ul class="brk">${items}</ul>
    </section>`;
}

/** Story T4, and Ryan's phone run (UAT finding 12): what happened to an item, as the row's label
 * ("Done", "Renamed"), and its detail beside the name ("from Plumber", "daily → weekly"). */
export function changeLabel(c: ItemChange): string {
  switch (c.kind) {
    case "added":
      return "Added";
    case "renamed":
      return "Renamed";
    case "moved":
      return "Moved";
    case "cadence":
      return "How often changed";
    case "done":
      return "Done";
    case "archived":
      return "Archived";
    case "unarchived":
      return "Unarchived";
    case "held":
      return "Held on list";
    case "released":
      return "Released";
  }
}

export function changeDetail(c: ItemChange): string {
  switch (c.kind) {
    case "renamed":
    case "moved":
      return `from ${c.from}`;
    case "cadence":
      return `${cadenceLabel(c.from)} → ${cadenceLabel(c.to)}`;
    case "added":
    case "done":
    case "archived":
    case "unarchived":
    case "held":
    case "released":
      return "";
  }
}

/** A row's day, with the time of day it happened when that was the same day (a retroactive entry
 * counts for an earlier day, so its clock time would mislead). A bare check-in that closed a visit
 * gives the visit's range (story C5): the time is said here, and nowhere else in the row. */
function whenHtml(day: string, at: string, shows?: CheckinShows): string {
  const on = (iso: string): boolean => dayKey(new Date(iso)) === day;
  if (!on(at)) return esc(fmtDay(day));
  const end = fmtTimeOfDay(at);
  const start = shows?.kind === "time" && shows.to !== undefined && on(shows.from) ? fmtTimeOfDay(shows.from) : end;
  return `${esc(fmtDay(day))} <span class="tod">${esc(start === end ? end : `${start}–${end}`)}</span>`;
}

const happenedHtml = (label: string): string => `<td class="happened"><span class="hlabel">${esc(label)}</span></td>`;

/** Empty optional cells say "—" on a computer and are left out of a phone's stacked row. */
const optCell = (cls: string, html: string | undefined): string =>
  html !== undefined ? `<td class="${cls}">${html}</td>` : `<td class="${cls} none">—</td>`;

const dotHtml = (category: string, m: HistoryModel, cls = ""): string =>
  `<span class="dot${cls}" style="background:${catColor(category, m.cats)}"></span>`;

/** The category cell. `once`: the row's name already says it ("Cello" in "Cello"), so on a computer
 * the column keeps only the colour, and on a phone the colour moves beside the name. */
const catCell = (category: string, m: HistoryModel, once: boolean, was = ""): string =>
  once
    ? `<td class="cat once"><span role="img" aria-label="${esc(category)}" title="${esc(category)}">${dotHtml(category, m)}</span></td>`
    : `<td class="cat">${dotHtml(category, m)}${esc(category)}${was}</td>`;

/** A row for an item opens its page from a tap anywhere on it (Ryan's phone run, 2026-12-17). The
 * name stays a real link, for the keyboard and screen readers; the row only adds a bigger target. */
const rowLink = (m: HistoryModel, itemId: string | undefined, canPost: boolean): string =>
  // Story W12: while choosing what to post about, a tap anywhere on the row chooses it instead.
  m.posting === true ? (canPost && m.writing === undefined ? ` data-post-row` : "") : itemId !== undefined ? ` data-row-href="#item/${encodeURIComponent(itemId)}"` : "";

/** Which row a post was started from, however the list is filtered since. */
const rowKey = (r: TableRow): string => (r.kind === "item" ? r.eventId : r.entryId);

/** Story W12: the button that starts a post from this row: about its item, or its category. */
function postButton(m: HistoryModel, r: { itemId?: string; category: string; entryId?: string }, row: string, what: string): string {
  if (m.posting !== true) return "";
  const about = r.itemId !== undefined ? ` data-item="${esc(r.itemId)}"` : ` data-cat="${esc(r.category)}"`;
  const entry = r.entryId !== undefined ? ` data-entry="${esc(r.entryId)}"` : "";
  return ` <button class="do small" data-action="publish-open"${about}${entry} data-row="${esc(row)}"${m.writing !== undefined ? " disabled" : ""} aria-label="Create post about ${esc(what)}">Create post…</button>`;
}

/** ADR-0070: Edit… on a row while fixing; hidden (keeping its space) while another row's box is open. */
function editButton(m: HistoryModel, row: string, what: string): string {
  if (m.fixing !== true || m.editing?.row === row) return "";
  return ` <button class="do small" data-action="hist-edit" data-row="${esc(row)}" aria-label="Edit ${esc(what)}">Edit…</button>`;
}

function itemRowHtml(r: ItemTableRow, m: HistoryModel): string {
  const name = r.linked && m.posting !== true
    ? `<a class="itemlink" href="#item/${encodeURIComponent(r.itemId)}"><b>${esc(r.name)}</b></a>`
    : `<b>${esc(r.name)}</b>`;
  const c = r.change;
  const time =
    c.kind === "done" && c.minutes !== undefined
      ? `${esc(fmtMin(c.minutes))}${wasHtml(c.wasMinutes !== undefined ? fmtMin(c.wasMinutes) : undefined)}`
      : "—";
  // ADR-0070: once Fix entries… is chosen from the gear, a Done gets Edit…, whose box can remove it.
  const when = fmtDay(r.day);
  // A move still names the category: where it went is the point of the row.
  const once = c.kind !== "moved" && sameName(r.name, r.category);
  const remove = c.kind === "done" ? editButton(m, rowKey(r), `${r.name}'s Done on ${when}`) : "";
  const post = r.linked
    ? postButton(m, { itemId: r.itemId, category: r.category, ...(c.kind === "done" && c.entryId !== undefined ? { entryId: c.entryId } : {}) }, rowKey(r), `${r.name}, ${changeLabel(c)} on ${when}`)
    : "";
  return `
        <tr class="change"${rowLink(m, r.linked ? r.itemId : undefined, r.linked)}>
          ${happenedHtml(changeLabel(c))}
          <td class="when mono">${whenHtml(r.day, r.at)}</td>
          <td class="what">${once ? dotHtml(r.category, m, " phone") : ""}${name}${changeDetail(c) !== "" ? ` <span class="change">${esc(changeDetail(c))}</span>` : ""}${remove}${post}</td>
          ${catCell(r.category, m, once)}
          ${optCell("sub", undefined)}
          ${optCell("tagcell", undefined)}
          <td class="min mono${c.kind === "done" && c.minutes !== undefined ? "" : " none"}">${time}</td>
        </tr>`;
}

/** Story T5 (ADR-0047): the Entries gear and its menu, which holds the less common actions. */
function gearHtml(m: HistoryModel): string {
  const open = m.menuOpen === true;
  const menu = open
    ? `<div class="histmenu" id="hist-menu" role="group" aria-label="Entries options">
        <button class="do" data-action="hist-posting" aria-pressed="${String(m.posting === true)}">Create a post…</button>
        <button class="do" data-action="hist-fixing" aria-pressed="${String(m.fixing === true)}">Fix entries…</button>
      </div>`
    : "";
  return `<span class="gearwrap"><button class="do gear" data-action="hist-menu" aria-expanded="${String(open)}"${open ? ` aria-controls="hist-menu"` : ""} aria-label="Entries options">⚙\uFE0E</button>${menu}</span>`;
}

/** While removing, or choosing what to post about, a line says what to do and how to stop. */
function removingHtml(m: HistoryModel): string {
  if (m.posting === true)
    return `<p class="removing-note"${m.writing !== undefined ? ` style="visibility:hidden"` : ""}>Choose Create post… on what you'd like to write about. <button class="do small" data-action="hist-posting-off">Finished</button></p>`;
  if (m.fixing !== true) return "";
  return `<p class="removing-note">Choose Edit… on the entry to fix. <button class="do small" data-action="hist-fixing-off">Finished</button></p>`;
}

/** Story T4: Everything · Time only · Item changes. */
function kindHtml(kind: HistKind): string {
  const seg = (k: HistKind, label: string): string =>
    `<button data-action="hist-kind" data-k="${k}" aria-pressed="${String(k === kind)}">${label}</button>`;
  return `<div class="segctl" role="group" aria-label="Which entries">${seg("all", "Everything")}${seg("time", "Time only")}${seg("items", "Item changes")}</div>`;
}

/** The Entries panel: on History, and (story T8) on a category's focus page. */
export function entriesHtml(m: HistoryModel): string {
  const rowHtml = (r: TableRow): string => {
      if (r.kind === "item") return itemRowHtml(r, m);
      const dateStr = fmtDay(r.day);
      const name =
        r.item !== undefined && m.posting === true
          ? `<b>${esc(r.item)}</b> `
          : r.item !== undefined && r.itemId !== undefined
          ? `<a class="itemlink" href="#item/${encodeURIComponent(r.itemId)}"><b>${esc(r.item)}</b></a> `
          : "";
      const min = r.minutes !== undefined ? fmtMin(r.minutes) : "—";
      const time = r.removed
        ? `<s>${esc(min)}</s> <span class="chip">removed</span> <button class="do small" data-action="put-back" data-entry="${esc(r.entryId)}" aria-label="Put back ${esc(r.item ?? r.category)}'s ${esc(min)} on ${esc(dateStr)}">Put back</button>`
        : `${esc(min)}${wasHtml(r.was?.minutes !== undefined ? fmtMin(r.was.minutes) : undefined)}`;
      const tags =
        r.tags.length > 0
          ? `<span class="tags">${r.tags.map((t) => `<span class="chip tag">${esc(t)}</span>`).join("")}</span>`
          : undefined;
      // The time of a row with no link or note is under When, so it isn't repeated here.
      const once = r.item !== undefined && r.was?.category === undefined && sameName(r.item, r.category);
      const what = `${once ? dotHtml(r.category, m, " phone") : ""}${name}${r.step !== undefined ? `<span class="chip step">${esc(r.step)}</span> ` : ""}${r.shows.kind === "time" ? "" : checkinHtml(r.shows)}${r.removed ? "" : postButton(m, r, rowKey(r), `${r.item ?? r.category}, ${r.happened} on ${dateStr}`)}${r.removed ? "" : editButton(m, rowKey(r), `${r.item ?? r.category}'s ${r.minutes !== undefined ? fmtMin(r.minutes) : "check-in"} on ${dateStr}`)}`;
      return `
        <tr${r.removed ? ` class="removed"` : ""}${rowLink(m, r.item !== undefined ? r.itemId : undefined, !r.removed)}>
          ${happenedHtml(r.happened)}
          <td class="when mono">${whenHtml(r.day, r.at, r.shows)}${wasHtml(r.was?.effectiveDay !== undefined ? fmtDay(r.was.effectiveDay) : undefined)}</td>
          ${optCell("what", what !== "" ? what : undefined)}
          ${catCell(r.category, m, once, wasHtml(r.was?.category))}
          ${optCell("sub", r.subCategory !== undefined ? esc(r.subCategory) : undefined)}
          ${optCell("tagcell", tags)}
          <td class="min mono${r.minutes === undefined && !r.removed ? " none" : ""}">${time}</td>
        </tr>`;
  };
  const w = m.writing;
  const shown = w !== undefined && m.rows.some((r) => rowKey(r) === w.row);
  const e = m.editing;
  const rows = m.rows
    .map(
      (r) =>
        rowHtml(r) +
        (shown && rowKey(r) === w.row ? `<tr class="postrow"><td colspan="7">${w.form}</td></tr>` : "") +
        (e !== undefined && rowKey(r) === e.row ? `<tr class="postrow editrow"><td colspan="7">${e.form}</td></tr>` : "")
    )
    .join("");
  // Its row has been filtered out: the form stays, above the list.
  const above = w !== undefined && !shown ? w.form : "";
  const range = m.of === undefined ? " in range" : "";
  return `
    <section class="panelbox" aria-label="${m.of !== undefined ? `${esc(m.of)} history` : "Log entries"}">
      <header class="hasgear"><h2>${m.of !== undefined ? "History" : "Entries"}</h2>${gearHtml(m)}${kindHtml(m.kind)}<span class="sub">${m.rows.length < m.totalEntries ? `${String(m.rows.length)} most recent of ${String(m.totalEntries)}${range}` : `all ${String(m.totalEntries)}${range}`}</span></header>${removingHtml(m)}${above}
      <div class="tablewrap">
        <table>
          <thead><tr>
            <th>What happened</th><th>When</th><th>What</th><th>Category</th><th>Sub-category</th><th>Tags</th><th class="min">Time</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>${
        m.rows.length < m.totalEntries
          ? `<p class="more"><button class="do" data-action="hist-all">Show all ${String(m.totalEntries)} entries</button></p>`
          : ""
      }
    </section>`;
}

/** The whole page below the top bar. The chart SVG is injected afterward by
 * app.ts into #hist-chart, once the container's width is measurable. */
export function historyHtml(m: HistoryModel): string {
  if (m.cats.length === 0) {
    return `
      <section class="firstrun">
        <h2>No history yet</h2>
        <p>Log time from the board — with a category, an optional sub-category, and
        optional tags — and it shows up here, sliceable by day, week, month, and year.</p>
      </section>`;
  }
  return `
    ${filtersHtml(m)}
    ${tilesHtml(m)}
    <section class="panelbox" aria-label="Time logged">
      <header>
        <h2>${esc(chartTitle(m))}</h2>
        <span class="sub">per ${esc(m.period)}</span>
        <div class="legend">${legendHtml(m)}</div>
      </header>
      <div class="chartwrap">
        <div id="hist-chart"></div>
        <div class="tooltip" id="hist-tip"></div>
      </div>
    </section>
    <div class="panels">
      ${byCategoryHtml(m)}
      ${byTagHtml(m)}
    </div>
    ${entriesHtml(m)}`;
}

// ── the chart: stacked columns, SVG ────────────────────────────────────────
// Mark specs: bars ≤24px, 4px rounded cap on the topmost segment (square at
// the baseline), 2px surface gaps between stacked segments, solid hairline
// gridlines, one axis. Tooltips ride pointerover/focus in app.ts.

function niceMax(m: number): number {
  const steps = [
    60, 120, 180, 240, 300, 360, 480, 600, 900, 1200, 1800, 2400, 3600, 4800,
    6000, 9000, 12000, 18000, 24000,
  ];
  for (const s of steps) {
    if (m <= s * 4) return Math.max(s, Math.ceil(m / s) * s);
  }
  return Math.ceil(m / 24000) * 24000;
}

export function chartSvg(m: HistoryModel, width: number): string {
  const W = Math.max(320, width);
  const plotH = 240;
  const axisB = 26;
  const padL = 44;
  const padR = 8;
  const padT = 8;
  const H = padT + plotH + axisB;
  const maxTotal = Math.max(...m.buckets.map(bucketTotal), 1);
  const yMax = niceMax(maxTotal);
  const ticks = 4;
  const y = (min: number): number => padT + plotH - (min / yMax) * plotH;

  const parts: string[] = [];
  for (let i = 0; i <= ticks; i++) {
    const v = (yMax / ticks) * i;
    const yy = y(v);
    parts.push(
      `<line x1="${String(padL)}" x2="${String(W - padR)}" y1="${String(yy)}" y2="${String(yy)}" stroke="var(--line)" stroke-width="1" />`,
      `<text x="${String(padL - 8)}" y="${String(yy + 3.5)}" text-anchor="end" fill="var(--ink-3)" font-size="10" font-family="ui-monospace, Menlo, monospace">${v === 0 ? "0" : fmtMin(v)}</text>`
    );
  }

  const n = m.buckets.length;
  const plotW = W - padL - padR;
  const band = plotW / n;
  const barW = Math.min(24, band * 0.62);
  const GAP = 2;
  const labelEvery = Math.max(1, Math.ceil((n * 60) / plotW));

  m.buckets.forEach((b, i) => {
    const cx = padL + band * i + band / 2;
    const segs = m.names
      .map((name) => ({ name, min: b.minutes[name] ?? 0 }))
      .filter((s) => s.min > 0);
    const total = segs.reduce((a, s) => a + s.min, 0);
    const label = bucketLabel(m.period, b.start, i === 0);
    const aria =
      total === 0
        ? `${label}: nothing logged`
        : `${label}: ${segs.map((s) => `${s.name} ${fmtMin(s.min)}`).join(", ")}`;

    const seg: string[] = [];
    // Stack bottom-up. Each non-top segment gives up GAP px at its own top,
    // so a 2px surface gap separates every adjacent pair while the bottom
    // stays square on the baseline and the top keeps its rounded cap.
    let yTop = y(0);
    segs.forEach((s, si) => {
      const hRaw = (s.min / yMax) * plotH;
      const yy = yTop - hRaw;
      const x0 = cx - barW / 2;
      const isTop = si === segs.length - 1;
      const fill = m.colorOf(s.name);
      if (isTop && hRaw >= 5) {
        const r = 4;
        seg.push(
          `<path class="hseg" fill="${fill}" d="M${String(x0)},${String(yy + hRaw)} L${String(x0)},${String(yy + r)} Q${String(x0)},${String(yy)} ${String(x0 + r)},${String(yy)} L${String(x0 + barW - r)},${String(yy)} Q${String(x0 + barW)},${String(yy)} ${String(x0 + barW)},${String(yy + r)} L${String(x0 + barW)},${String(yy + hRaw)} Z" />`
        );
      } else {
        const h = isTop ? Math.max(1, hRaw) : Math.max(1, hRaw - GAP);
        seg.push(
          `<rect class="hseg" x="${String(x0)}" y="${String(isTop ? yy : yy + GAP)}" width="${String(barW)}" height="${String(h)}" fill="${fill}" />`
        );
      }
      yTop = yy;
    });

    // Hit target: the whole band, full plot height — far bigger than the mark.
    parts.push(
      `<g class="col" tabindex="0" role="img" aria-label="${esc(aria)}" data-i="${String(i)}" data-ax="${String(Math.round(cx))}" data-ay="${String(Math.round(y(total)))}">` +
        `<rect class="hit" x="${String(padL + band * i + 1)}" y="${String(padT)}" width="${String(band - 2)}" height="${String(plotH)}" fill="transparent" />` +
        seg.join("") +
        `</g>`
    );

    if (i % labelEvery === 0) {
      parts.push(
        `<text x="${String(cx)}" y="${String(padT + plotH + 16)}" text-anchor="middle" fill="var(--ink-3)" font-size="10">${esc(label)}</text>`
      );
    }
  });

  parts.push(
    `<line x1="${String(padL)}" x2="${String(W - padR)}" y1="${String(y(0))}" y2="${String(y(0))}" stroke="var(--line)" stroke-width="1" />`
  );

  return `<svg width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}" role="img" aria-label="Minutes logged per ${esc(m.period)}, stacked by series">${parts.join("")}</svg>`;
}

/** Tooltip body for bucket `i` — values lead, series names follow, one row
 * per series present plus a total. */
export function tooltipHtml(m: HistoryModel, i: number): string {
  const b = m.buckets[i];
  if (b === undefined) return "";
  const segs = m.names
    .map((name) => ({ name, min: b.minutes[name] ?? 0 }))
    .filter((s) => s.min > 0);
  const rows = [...segs]
    .reverse()
    .map(
      (s) => `
      <div class="row">
        <span class="key" style="background:${m.colorOf(s.name)}"></span>
        <span class="val">${fmtMin(s.min)}</span>
        <span class="name">${esc(s.name)}</span>
      </div>`
    )
    .join("");
  const total =
    segs.length > 1
      ? `<div class="row total"><span class="key"></span><span class="val">${fmtMin(
          segs.reduce((a, s) => a + s.min, 0)
        )}</span><span class="name">total</span></div>`
      : "";
  return `
    <div class="when">${esc(bucketLabel(m.period, b.start, false))}</div>
    ${segs.length === 0 ? `<div class="name">nothing logged</div>` : rows}
    ${total}`;
}
