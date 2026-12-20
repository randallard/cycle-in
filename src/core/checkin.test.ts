import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { checkinFields, checkinShows, isWebLink } from "./checkin";
import { reduce } from "./reduce";
import { deriveVisits } from "./visits";

describe("checkinFields: the C4 rules", () => {
  it("a link alone is a check-in", () => {
    expect(checkinFields({ link: "https://youtu.be/abc", notes: "" })).toEqual({
      ok: true,
      fields: { link: "https://youtu.be/abc" },
    });
  });

  it("a note alone is a check-in", () => {
    expect(checkinFields({ link: "", notes: "bar 12 clean at last" })).toEqual({
      ok: true,
      fields: { notes: "bar 12 clean at last" },
    });
  });

  it("both is a check-in", () => {
    expect(checkinFields({ link: "http://example.com/v", notes: "take 3", minutes: 20 })).toEqual({
      ok: true,
      fields: { link: "http://example.com/v", notes: "take 3", minutes: 20 },
    });
  });

  it("neither is a bare check-in", () => {
    expect(checkinFields({ link: "", notes: "" })).toEqual({ ok: true, fields: {} });
  });

  it("whitespace counts as blank", () => {
    expect(checkinFields({ link: "   ", notes: " \t" })).toEqual({ ok: true, fields: {} });
  });

  it("a link that isn't a web address is refused", () => {
    for (const link of ["javascript:alert(1)", "data:text/html,x", "mailto:a@b.c", "/relative", "youtu.be/abc"]) {
      expect(checkinFields({ link, notes: "fine" })).toEqual({ ok: false, reason: "link-not-web" });
    }
  });
});

const blankish = fc.constantFrom("", " ", "\t", "  \n ");
const text = fc.oneof(blankish, fc.string({ maxLength: 40 }));
const webLink = fc.webUrl({ validSchemes: ["http", "https"] });
const minutes = fc.option(fc.integer({ min: 1, max: 1440 }), { nil: undefined });

describe("checkinFields: properties", () => {
  it("without a link, every combination submits", async () => {
    await fc.assert(
      fc.property(blankish, text, minutes, (link, notes, m) => {
        const r = checkinFields({ link, notes, ...(m !== undefined ? { minutes: m } : {}) });
        expect(r.ok).toBe(true);
      })
    );
  });

  it("with a web link, every combination submits and keeps the link", async () => {
    await fc.assert(
      fc.property(webLink, text, minutes, (link, notes, m) => {
        const r = checkinFields({ link, notes, ...(m !== undefined ? { minutes: m } : {}) });
        expect(r).toMatchObject({ ok: true, fields: { link: link.trim() } });
      })
    );
  });

  it("a non-blank link is refused exactly when it isn't a web address", async () => {
    await fc.assert(
      fc.property(fc.oneof(webLink, fc.string({ minLength: 1, maxLength: 40 })), text, (link, notes) => {
        fc.pre(link.trim() !== "");
        const r = checkinFields({ link, notes });
        expect(r.ok).toBe(isWebLink(link.trim()));
      })
    );
  });

  it("no field is ever an empty or padded string", async () => {
    await fc.assert(
      fc.property(fc.oneof(webLink, blankish), text, (link, notes) => {
        const r = checkinFields({ link, notes });
        if (!r.ok) return;
        for (const v of [r.fields.link, r.fields.notes]) {
          if (v !== undefined) {
            expect(v).not.toBe("");
            expect(v).toBe(v.trim());
          }
        }
      })
    );
  });
});

// ── story C5: what a check-in shows ────────────────────────────────────────

const iso = (minutes: number): string => new Date(Date.UTC(2026, 11, 13, 18, 0) + minutes * 60_000).toISOString();
const entry = (extra: { link?: string; notes?: string } = {}) => ({ eventId: "ev-log", at: iso(25), ...extra });

describe("checkinShows: the C5 rules", () => {
  it("a link alone shows the link", () => {
    expect(checkinShows(entry({ link: "https://x.test/a" }), [])).toEqual({ kind: "link", link: "https://x.test/a" });
  });
  it("a note alone shows the note", () => {
    expect(checkinShows(entry({ notes: "bow arm better" }), [])).toEqual({ kind: "note", note: "bow arm better" });
  });
  it("both show both", () => {
    expect(checkinShows(entry({ link: "https://x.test/a", notes: "n" }), [])).toEqual({
      kind: "both",
      link: "https://x.test/a",
      note: "n",
    });
  });
  it("neither, with no visit before it, shows its time alone", () => {
    expect(checkinShows(entry(), [])).toEqual({ kind: "time", from: iso(25) });
  });
  it("neither, closing a visit that started earlier, shows the visit's range", () => {
    const visit = { start: iso(0), eventIds: ["ev-start", "ev-log"] };
    expect(checkinShows(entry(), [visit])).toEqual({ kind: "time", from: iso(0), to: iso(25) });
  });
  it("from real events: Start, then a bare check-in, reads as a range", () => {
    const events: CycleEvent[] = [
      { id: "e1", at: iso(0), v: 1, kind: "item-started", itemId: "cello" },
      { id: "e2", at: iso(25), v: 1, kind: "time-logged", entryId: "l1", category: "music", itemId: "cello" },
    ];
    const [logged] = reduce(events).logEntries;
    expect(logged).toBeDefined();
    if (logged === undefined) return;
    expect(logged).toMatchObject({ eventId: "e2", at: iso(25) });
    expect(checkinShows(logged, deriveVisits(events).get("cello") ?? [])).toEqual({
      kind: "time",
      from: iso(0),
      to: iso(25),
    });
  });
});

describe("checkinShows: properties", () => {
  const maybe = <T>(a: fc.Arbitrary<T>) => fc.option(a, { nil: undefined });
  const visitArb = fc.record({
    start: fc.integer({ min: 0, max: 600 }).map(iso),
    hasLog: fc.boolean(),
  });
  const caseArb = fc.record({
    link: maybe(webLink),
    notes: maybe(fc.string({ minLength: 1, maxLength: 40 })),
    at: fc.integer({ min: 0, max: 600 }).map(iso),
    visits: fc.array(visitArb, { maxLength: 4 }),
  });
  type Case = typeof caseArb extends fc.Arbitrary<infer R> ? R : never;
  const build = (c: Case) => {
    const e = {
      eventId: "ev-log",
      at: c.at,
      ...(c.link !== undefined ? { link: c.link } : {}),
      ...(c.notes !== undefined ? { notes: c.notes } : {}),
    };
    const visits = c.visits.map((v, i) => ({ start: v.start, eventIds: v.hasLog ? ["ev-log"] : [`other-${String(i)}`] }));
    return { e, visits, shows: checkinShows(e, visits) };
  };

  it("shows exactly what the check-in carries: link, note, both, or time when neither", async () => {
    await fc.assert(
      fc.property(caseArb, (c) => {
        const { shows } = build(c);
        const expected =
          c.link !== undefined && c.notes !== undefined
            ? "both"
            : c.link !== undefined
              ? "link"
              : c.notes !== undefined
                ? "note"
                : "time";
        expect(shows.kind).toBe(expected);
        if (shows.kind === "link" || shows.kind === "both") expect(shows.link).toBe(c.link);
        if (shows.kind === "note" || shows.kind === "both") expect(shows.note).toBe(c.notes);
      })
    );
  });

  it("a time range always ends at the check-in and starts strictly before it, at a visit it closed", async () => {
    await fc.assert(
      fc.property(caseArb, (c) => {
        const { e, visits, shows } = build(c);
        if (shows.kind !== "time") return;
        if (shows.to === undefined) {
          expect(shows.from).toBe(e.at);
          return;
        }
        expect(shows.to).toBe(e.at);
        expect(shows.from < shows.to).toBe(true);
        expect(visits.some((v) => v.start === shows.from && v.eventIds.includes(e.eventId))).toBe(true);
      })
    );
  });
});
