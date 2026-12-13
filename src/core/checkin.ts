/** A check-in's fields, from what was typed into the check-in form (story C4).
 *
 * Any combination submits: a link, a note, minutes, all of them, or none. None is a
 * bare check-in, and its time is the event's own time. A link, when given, must be a
 * web address (`isWebLink`). That's the one rule that can refuse a check-in. */

/** Whether a user-supplied link is a web address we're willing to render as a
 * clickable anchor. Callers check this *before* emitting an `<a>`, so an
 * unusable link is shown as inert text rather than a link that goes nowhere. */
export function isWebLink(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** The form's raw values. `minutes` is already parsed (absent when blank). */
export interface CheckinInput {
  link: string;
  notes: string;
  minutes?: number;
}

/** What goes on the `time-logged` event. Blank fields are absent, never "". */
export interface CheckinFields {
  link?: string;
  notes?: string;
  minutes?: number;
}

export type CheckinResult =
  | { ok: true; fields: CheckinFields }
  | { ok: false; reason: "link-not-web" };

export function checkinFields(input: CheckinInput): CheckinResult {
  const link = input.link.trim();
  const notes = input.notes.trim();
  if (link !== "" && !isWebLink(link)) return { ok: false, reason: "link-not-web" };
  return {
    ok: true,
    fields: {
      ...(link !== "" ? { link } : {}),
      ...(notes !== "" ? { notes } : {}),
      ...(input.minutes !== undefined ? { minutes: input.minutes } : {}),
    },
  };
}

/** What a check-in shows in the history (story C5): its link, its note, both, or, with
 * neither, its time. `from`/`to` are ISO times. `to` is present only when the check-in closed
 * a visit that began earlier, giving a time range (C3, ADR-0022). */
export type CheckinShows =
  | { kind: "link"; link: string }
  | { kind: "note"; note: string }
  | { kind: "both"; link: string; note: string }
  | { kind: "time"; from: string; to?: string };

/** The parts of a log entry a check-in's display depends on. */
export interface CheckinEntry {
  eventId: string;
  at: string;
  link?: string;
  notes?: string;
}

/** The visit fields this needs (a `Visit` from `visits.ts` fits). */
export interface VisitSpan {
  start: string;
  eventIds: readonly string[];
}

export function checkinShows(entry: CheckinEntry, visits: readonly VisitSpan[]): CheckinShows {
  const { link, notes } = entry;
  if (link !== undefined && notes !== undefined) return { kind: "both", link, note: notes };
  if (link !== undefined) return { kind: "link", link };
  if (notes !== undefined) return { kind: "note", note: notes };
  const visit = visits.find((v) => v.eventIds.includes(entry.eventId));
  // The check-in closes the visit it's in, so the visit runs from its start to this check-in.
  return visit !== undefined && visit.start < entry.at
    ? { kind: "time", from: visit.start, to: entry.at }
    : { kind: "time", from: entry.at };
}
