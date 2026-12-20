// Story M4: the photos file, the limit of 35, "changed since the last backup", and the style question.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { BACKDROP_STYLES } from "./backdrop";
import { isWebLink } from "./checkin";
import type { PhotoRecord } from "./photobundle";
import {
  MAX_PHOTOS,
  PHOTOS_FORMAT,
  formatOf,
  mergePhotos,
  parsePhotos,
  photosChanged,
  photosFingerprint,
  recordOf,
  serializePhotos,
  styleQuestion,
} from "./photobundle";
import { EXAMPLES } from "./photosearch";

const unit = fc.double({ min: 0, max: 1, noNaN: true });
const b64 = fc.uint8Array({ minLength: 1, maxLength: 30 }).map((b) => Buffer.from(b).toString("base64"));
const record: fc.Arbitrary<PhotoRecord> = fc
  .record({
    id: fc.uuid(),
    addedAt: fc.constant("2026-12-13T12:00:00.000Z"),
    width: fc.integer({ min: 1, max: 2000 }),
    height: fc.integer({ min: 1, max: 2000 }),
    subject: fc.record({ x: unit, y: unit }),
    jpeg: b64,
    credit: fc.option(fc.constantFrom(...EXAMPLES.map((e) => e.credit)), { nil: undefined }),
  })
  .map(({ credit, ...r }) => (credit === undefined ? r : { ...r, credit }));
const style = fc.constantFrom(...BACKDROP_STYLES);

describe("the photos file", () => {
  it("reads back exactly what it wrote, with the style", async () => {
    await fc.assert(
      fc.property(fc.uniqueArray(record, { selector: (r) => r.id, maxLength: 8 }), style, fc.uniqueArray(fc.record({ id: fc.uuid(), jpeg: b64 }), { selector: (r) => r.id, maxLength: 4 }), (photos, st, postPhotos) => {
        const back = parsePhotos(serializePhotos(photos, st, "2026-12-13T12:00:00.000Z", postPhotos));
        expect(back).toEqual({ style: st, photos, postPhotos, skipped: 0 });
      })
    );
  });

  it("is told apart from the event bundle by its format", () => {
    expect(formatOf(JSON.parse(serializePhotos([], "frost", "x")))).toBe(PHOTOS_FORMAT);
    expect(formatOf({ format: "cycle-in-events" })).toBe("cycle-in-events");
    expect(formatOf(null)).toBeUndefined();
  });

  it("refuses what isn't a photos file it reads, saying why", () => {
    expect(() => parsePhotos("not json")).toThrow("isn't a cycle-in file");
    expect(() => parsePhotos(JSON.stringify({ format: "cycle-in-events" }))).toThrow("isn't a cycle-in photos file");
    expect(() => parsePhotos(JSON.stringify({ format: PHOTOS_FORMAT, photosVersion: 2, photos: [] }))).toThrow("newer cycle-in");
    expect(() => parsePhotos(JSON.stringify({ format: PHOTOS_FORMAT, photosVersion: 1 }))).toThrow("no photos");
  });

  it("skips and counts a record it can't use, and a repeated one, keeping the rest", () => {
    const good = { id: "a", width: 10, height: 10, subject: { x: 0.5, y: 0.5 }, jpeg: "AAAA" };
    const file = JSON.stringify({
      format: PHOTOS_FORMAT,
      photosVersion: 1,
      style: "sideways",
      postPhotos: [{ id: "p", jpeg: "AAAA" }, { id: "p", jpeg: "AAAA" }, { id: "q", jpeg: "no!" }, null],
      photos: [good, good, { ...good, id: "b", jpeg: "not base64!" }, { ...good, id: "c", width: 0 }, { id: "d", width: 1, height: 1 }, "x"],
    });
    const back = parsePhotos(file);
    expect(back.photos.map((p) => p.id)).toEqual(["a"]);
    expect(back.postPhotos.map((p) => p.id)).toEqual(["p"]);
    expect(back.skipped).toBe(8);
    expect(back.style).toBeUndefined();
  });

  it("whatever a record holds, what's kept has a picture or a web link, a subject inside the photo, and web links only", async () => {
    const any = fc.oneof(fc.string(), fc.integer(), fc.double(), fc.constant(null), fc.webUrl(), fc.constant("javascript:x"), b64);
    await fc.assert(
      fc.property(
        fc.record({ id: any, width: any, height: any, jpeg: any, link: any, subject: fc.record({ x: any, y: any }), credit: fc.record({ pageUrl: any, site: any, licence: any, byUrl: any }) }),
        (raw) => {
          const r = recordOf(raw);
          if (r === undefined) return;
          expect(r.jpeg !== undefined || (r.link !== undefined && isWebLink(r.link))).toBe(true);
          expect(r.subject.x >= 0 && r.subject.x <= 1 && r.subject.y >= 0 && r.subject.y <= 1).toBe(true);
          if (r.credit !== undefined) {
            expect(isWebLink(r.credit.pageUrl)).toBe(true);
            if (r.credit.byUrl !== undefined) expect(isWebLink(r.credit.byUrl)).toBe(true);
          }
        }
      )
    );
  });
});

describe("importing merges under the limit", () => {
  const ids = fc.array(fc.constantFrom(...Array.from({ length: 60 }, (_, i) => `p${String(i)}`)), { maxLength: 60 });
  it(`never takes a device past ${String(MAX_PHOTOS)}, never adds one twice, and accounts for every photo`, async () => {
    await fc.assert(
      fc.property(fc.uniqueArray(fc.constantFrom(...Array.from({ length: 50 }, (_, i) => `p${String(i)}`)), { maxLength: MAX_PHOTOS }), ids, (here, incomingIds) => {
        const incoming = [...new Set(incomingIds)].map((id) => ({ id }));
        const m = mergePhotos(here, incoming);
        const after = [...here, ...m.add.map((p) => p.id)];
        expect(after.length).toBeLessThanOrEqual(MAX_PHOTOS);
        expect(new Set(after).size).toBe(after.length);
        expect(m.add.length + m.already + m.over).toBe(incoming.length);
        expect(m.already).toBe(incoming.filter((p) => here.includes(p.id)).length);
        if (m.over > 0) expect(after.length).toBe(MAX_PHOTOS);
      })
    );
  });
});

describe("changed since the last backup", () => {
  const p = (id: string, x = 0.5) => ({ id, subject: { x, y: 0.5 } });
  it("is a change to which photos there are or where a subject is, not their order", () => {
    const before = photosFingerprint([p("a"), p("b")]);
    expect(photosChanged(photosFingerprint([p("b"), p("a")]), before)).toBe(false);
    expect(photosChanged(photosFingerprint([p("a")]), before)).toBe(true);
    // A saved post's photo counts (ADR-0051).
    expect(photosChanged(photosFingerprint([p("a"), p("b")], ["x"]), before)).toBe(true);
    expect(photosChanged(photosFingerprint([p("a"), p("b"), p("c")]), before)).toBe(true);
    expect(photosChanged(photosFingerprint([p("a", 0.2), p("b")]), before)).toBe(true);
  });
  it("is nothing with no photos and no backup, and anything once there are photos never backed up", () => {
    expect(photosChanged(photosFingerprint([]), undefined)).toBe(false);
    expect(photosChanged(photosFingerprint([p("a")]), undefined)).toBe(true);
  });
});

describe("the style question", () => {
  it("asks only when the file says and this device differs; offers all when this one never chose", async () => {
    await fc.assert(
      fc.property(fc.option(style, { nil: undefined }), fc.option(style, { nil: undefined }), (there, here) => {
        const q = styleQuestion(there, here);
        if (there === undefined || there === here) expect(q).toBeUndefined();
        else expect(q).toEqual(here === undefined ? { there } : { there, here });
      })
    );
  });
});
