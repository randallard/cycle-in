// Story C2 (ADR-0023): a time-option that opens one step of its show already looping.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { loopLink, startLink } from "./loop";
import { reduce } from "./reduce";
import type { BvSource } from "./types";

const webUrl = fc.webUrl({ validSchemes: ["http", "https"], withQueryParameters: true, withFragments: true });
const nodeId = fc.stringMatching(/^[a-z0-9][a-z0-9-]{0,20}$/);

describe("loopLink", () => {
  it("keeps the player page and its query, sets loop=1 once, and makes the step the hash", async () => {
    await fc.assert(
      fc.property(webUrl, nodeId, (player, node) => {
        const link = loopLink(player, node);
        expect(link).toBeDefined();
        const out = new URL(link ?? "");
        const src = new URL(player);
        expect(out.origin + out.pathname).toBe(src.origin + src.pathname);
        expect(out.searchParams.getAll("loop")).toEqual(["1"]);
        expect(out.hash).toBe(`#${node}`);
        src.searchParams.delete("loop");
        out.searchParams.delete("loop");
        expect([...out.searchParams]).toEqual([...src.searchParams]);
      })
    );
  });

  it("aims an existing loop link at another step without stacking anything", async () => {
    await fc.assert(
      fc.property(webUrl, nodeId, nodeId, (player, a, b) => {
        expect(loopLink(loopLink(player, a) ?? "", b)).toBe(loopLink(player, b));
      })
    );
  });

  it("refuses a player link that isn't a web address, and an empty step", async () => {
    await fc.assert(
      fc.property(fc.string(), nodeId, (s, node) => {
        fc.pre(!/^\s*https?:\/\//i.test(s));
        expect(loopLink(s, node)).toBeUndefined();
      })
    );
    expect(loopLink("javascript:alert(1)", "a")).toBeUndefined();
    expect(loopLink("https://example.com/player.html", "")).toBeUndefined();
  });

  it("builds the link Ryan's show needs", () => {
    expect(
      loopLink("https://randallard.github.io/branching-video/player.html?config=live/cello.json", "chorus")
    ).toBe("https://randallard.github.io/branching-video/player.html?config=live%2Fcello.json&loop=1#chorus");
  });
});

describe("loop-step-set and loop-step-cleared", () => {
  const PLAYER = "https://example.com/player.html?config=live/cello.json";
  const bvSource: BvSource = {
    showId: "cello",
    showTitle: "Cello",
    steps: [
      { nodeId: "s1", title: "Verse" },
      { nodeId: "s2", title: "Chorus" },
    ],
  };
  const added: CycleEvent = {
    id: "add",
    at: "2026-12-06T00:00:00.000Z",
    v: 1,
    kind: "item-added",
    item: { id: "cello", name: "Cello", category: "music", cadence: { kind: "daily" }, bvSource },
  };
  const edit = fc.oneof(
    fc.record({
      kind: fc.constant("loop-step-set" as const),
      nodeId: fc.constantFrom("s1", "s2", "not-a-step"),
      playerUrl: fc.constantFrom(PLAYER, "https://other.example/p.html", "ftp://example.com/p.html"),
    }),
    fc.record({ kind: fc.constant("loop-step-cleared" as const) })
  );
  const edits = fc.array(fc.tuple(edit, fc.integer({ min: 1, max: 59 })), { maxLength: 12 }).map((xs) =>
    xs.map(([body, sec], i): CycleEvent => ({
      ...body,
      id: `e${String(i).padStart(2, "0")}`,
      at: `2026-12-06T00:00:${String(sec).padStart(2, "0")}.000Z`,
      v: 1,
      itemId: "cello",
    }))
  );

  it("is the last valid edit in (at, id) order, whatever order the events arrive in", async () => {
    await fc.assert(
      fc.property(edits, (es) => {
        const ordered = [...es].sort((a, b) => (a.at === b.at ? (a.id < b.id ? -1 : 1) : a.at < b.at ? -1 : 1));
        let expected: { nodeId: string; playerUrl: string } | undefined;
        for (const e of ordered) {
          if (e.kind === "loop-step-cleared") expected = undefined;
          else if (e.kind === "loop-step-set" && e.nodeId !== "not-a-step" && /^https?:/.test(e.playerUrl))
            expected = { nodeId: e.nodeId, playerUrl: e.playerUrl };
        }
        const forward = reduce([added, ...es]).items["cello"];
        const backward = reduce([...es].reverse().concat(added)).items["cello"];
        expect(forward?.loop).toEqual(expected);
        expect(backward?.loop).toEqual(expected);
      })
    );
  });

  it("only ever loops a step of the item's own show, so starting it always has a link", async () => {
    await fc.assert(
      fc.property(edits, (es) => {
        const item = reduce([added, ...es]).items["cello"];
        if (item?.loop === undefined) {
          if (item) expect(startLink(item)).toBeUndefined();
          return;
        }
        expect(bvSource.steps.map((s) => s.nodeId)).toContain(item.loop.nodeId);
        expect(startLink(item)).toBe(loopLink(item.loop.playerUrl, item.loop.nodeId));
      })
    );
  });

  it("skips a malformed payload instead of breaking the item", () => {
    // cast (any-registry): a payload from another device or an old bundle, which import only
    // envelope-checks; the test is that the reducer tolerates it.
    const bad = { id: "x", at: "2026-12-06T00:00:01.000Z", v: 1, kind: "loop-step-set", itemId: "cello", nodeId: 7 } as unknown as CycleEvent;
    expect(reduce([added, bad]).items["cello"]?.loop).toBeUndefined();
  });
});
