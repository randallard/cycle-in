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
