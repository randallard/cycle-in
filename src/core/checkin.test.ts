import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { checkinFields, isWebLink } from "./checkin";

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
  it("without a link, every combination submits", () => {
    fc.assert(
      fc.property(blankish, text, minutes, (link, notes, m) => {
        const r = checkinFields({ link, notes, ...(m !== undefined ? { minutes: m } : {}) });
        expect(r.ok).toBe(true);
      })
    );
  });

  it("with a web link, every combination submits and keeps the link", () => {
    fc.assert(
      fc.property(webLink, text, minutes, (link, notes, m) => {
        const r = checkinFields({ link, notes, ...(m !== undefined ? { minutes: m } : {}) });
        expect(r).toMatchObject({ ok: true, fields: { link: link.trim() } });
      })
    );
  });

  it("a non-blank link is refused exactly when it isn't a web address", () => {
    fc.assert(
      fc.property(fc.oneof(webLink, fc.string({ minLength: 1, maxLength: 40 })), text, (link, notes) => {
        fc.pre(link.trim() !== "");
        const r = checkinFields({ link, notes });
        expect(r.ok).toBe(isWebLink(link.trim()));
      })
    );
  });

  it("no field is ever an empty or padded string", () => {
    fc.assert(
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
