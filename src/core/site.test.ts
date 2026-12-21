// Story W1 (ADR-0035): reading a pasted site address, and the site from the log.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import type { Site, SiteEntry } from "./site";
import { FIRST_SLOT, MAX_AUTHOR, actionsUrl, buildUrl, inviteMessage, joinFrom, joinUrl, newSlot, pagesUrl, parseOwner, parseSite, repoUrl, settingsUrl, siteOfPost, sitesFrom, templateUrl } from "./site";

const owner = fc.stringMatching(/^[A-Za-z0-9][A-Za-z0-9-]{0,10}$/);
const repo = fc.stringMatching(/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,15}$/).filter((r) => r !== "." && r !== "..");

describe("a site address", () => {
  it("reads the repo back from its GitHub address and its Pages address, however it's pasted", async () => {
    await fc.assert(
      fc.property(owner, repo, fc.constantFrom("", "/", ".git", "/tree/main"), (o, r, tail) => {
        const want = { owner: o, repo: r };
        const gh = parseSite(`  https://github.com/${o}/${r}${tail === ".git" && r.endsWith(".git") ? "" : tail}  `);
        expect(gh).toEqual(tail === ".git" ? { owner: o, repo: r.replace(/\.git$/, "") } : want);
        expect(parseSite(repoUrl(want))).toEqual(want);
        expect(parseSite(pagesUrl(want))).toEqual({ owner: o.toLowerCase(), repo: r });
      })
    );
  });
  it("refuses anything else", () => {
    for (const bad of [
      "",
      "my-site",
      "http://github.com/me/site",
      "https://gitlab.com/me/site",
      "https://github.com/me",
      "https://github.com/-me/site",
      "https://github.com/me/..",
      "javascript:alert(1)",
      "https://evil.example/github.com/me/site",
    ]) {
      expect(parseSite(bad), bad).toBeUndefined();
    }
  });
  it("gives the template, settings and Pages links", () => {
    const s = { owner: "Randallard", repo: "my-site" };
    expect(templateUrl()).toBe("https://github.com/new?template_owner=rk-cycle-in&template_name=cycle-in-site-starter&visibility=public");
    expect(settingsUrl(s)).toBe("https://github.com/Randallard/my-site/edit/main/site.yaml");
    expect(actionsUrl(s)).toBe("https://github.com/Randallard/my-site/actions");
    expect(buildUrl(s)).toBe("https://github.com/Randallard/my-site/actions/workflows/ci.yml");
    expect(pagesUrl(s)).toBe("https://randallard.github.io/my-site/");
  });
});

describe("the site in the log", () => {
  const set = (repo: string | undefined, author?: unknown, slot?: unknown) => ({ repo, author, slot });
  const one = "https://github.com/a/one";
  const two = "https://github.com/a/two";
  const names = (xs: readonly SiteEntry[]) => xs.map((x) => `${x.slot}:${x.site.repo}${x.author !== undefined ? `:${x.author}` : ""}`);

  it("without slots, is one site as before: the last good address; none clears it; a bad one is skipped", async () => {
    // The rule before ADR-0055, kept here as the reference for logs written before it.
    const before = (repos: readonly (string | undefined)[]): Site | undefined => {
      let site: Site | undefined;
      for (const r of repos) site = r === undefined ? undefined : (parseSite(r) ?? site);
      return site;
    };
    const repo = fc.option(fc.constantFrom(one, two, "nonsense", "https://me.github.io/three/"), { nil: undefined });
    await fc.assert(
      fc.property(fc.array(repo, { maxLength: 8 }), (repos) => {
        const sites = sitesFrom(repos.map((r) => set(r)));
        expect(sites.length).toBeLessThanOrEqual(1);
        expect(sites[0]?.site).toEqual(before(repos));
        expect(sites.every((x) => x.slot === FIRST_SLOT)).toBe(true);
      }),
    );
  });

  it("keeps a site per slot, in the order first added; none removes that one (ADR-0055)", () => {
    expect(names(sitesFrom([set(one), set(two, undefined, "site-2")]))).toEqual(["first:one", "site-2:two"]);
    // Changing the first site's address keeps its place.
    expect(names(sitesFrom([set(one), set(two, undefined, "site-2"), set("https://github.com/a/new")]))).toEqual(["first:new", "site-2:two"]);
    expect(names(sitesFrom([set(one), set(two, undefined, "site-2"), set(undefined)]))).toEqual(["site-2:two"]);
    expect(names(sitesFrom([set(one), set(two, undefined, "Bad Slot!")]))).toEqual(["first:one"]);
    expect(names(sitesFrom([set(one), set(two, undefined, 7)]))).toEqual(["first:one"]);
  });

  it("keeps your name for posts with each site (ADR-0054)", () => {
    expect(names(sitesFrom([set(one, "  Sam   Partner ")]))).toEqual(["first:one:Sam Partner"]);
    expect(names(sitesFrom([set(one, "Sam"), set(one)]))).toEqual(["first:one"]);
    expect(names(sitesFrom([set(one, "Sam"), set("nonsense", "Other")]))).toEqual(["first:one:Sam"]);
    expect(names(sitesFrom([set(one, "x".repeat(MAX_AUTHOR + 1))]))).toEqual(["first:one"]);
    expect(names(sitesFrom([set(one, 7), set(two, "Ours", "site-2")]))).toEqual(["first:one", "site-2:two:Ours"]);
    const e: CycleEvent = { id: "a", at: "2026-12-20T10:00:00Z", v: 1, kind: "site-set", repo: one, author: "Sam" };
    expect(reduce([e]).postAuthor).toBe("Sam");
  });

  it("knows which site a post went to, and finds a free slot", () => {
    const sites = sitesFrom([set(one), set(two, undefined, "site-2")]);
    expect(siteOfPost({}, sites)?.slot).toBe(FIRST_SLOT);
    expect(siteOfPost({ site: "https://github.com/A/TWO" }, sites)?.slot).toBe("site-2");
    expect(siteOfPost({ site: "https://github.com/a/gone" }, sites)?.site).toEqual({ owner: "a", repo: "gone" });
    expect(newSlot(sites)).toBe("site-3");
    expect(newSlot([])).toBe("site-2");
  });

  it("comes through the reducer, in event order whatever order they arrive in", () => {
    const ev = (id: string, at: string, repo?: string): CycleEvent => ({ id, at, v: 1, kind: "site-set", ...(repo !== undefined ? { repo } : {}) });
    const a = ev("a", "2026-12-14T10:00:00Z", "https://github.com/me/first");
    const b = ev("b", "2026-12-14T11:00:00Z", "https://me.github.io/second/");
    expect(reduce([b, a]).site).toEqual({ owner: "me", repo: "second" });
    expect(reduce([a, b, ev("c", "2026-12-14T12:00:00Z")]).site).toBeUndefined();
  });
  it("lists every site, and the site each post went to, through the reducer (ADR-0055)", () => {
    const at = "2026-12-20T10:00:00Z";
    const events: CycleEvent[] = [
      { id: "s1", at, v: 1, kind: "site-set", repo: "https://github.com/me/mine" },
      { id: "s2", at, v: 1, kind: "site-set", repo: "https://github.com/us/ours", author: "Sam", slot: "site-2" },
      { id: "i1", at, v: 1, kind: "item-added", item: { id: "i", name: "Walk", category: "Home", cadence: { kind: "daily" } } },
      { id: "p1", at, v: 1, kind: "post-published", itemId: "i", dir: "2026-12-20-walk", title: "Walk", item: "walk", site: "https://github.com/us/ours" },
      { id: "p2", at, v: 1, kind: "post-published", itemId: "i", dir: "2026-12-20-walk-2", title: "Walk", item: "walk", site: "not an address" },
    ];
    const st = reduce(events);
    expect(names(st.sites)).toEqual(["first:mine", "site-2:ours:Sam"]);
    expect(st.site).toEqual({ owner: "me", repo: "mine" });
    expect(st.postAuthor).toBeUndefined();
    expect(st.posts.map((p) => siteOfPost(p, st.sites)?.slot)).toEqual(["site-2", FIRST_SLOT]);
  });
});

describe("sharing a site (W18, ADR-0056, ADR-0057)", () => {
  const app = "https://rk-cycle-in.github.io/cycle-in/";
  const ours = { owner: "our-farm", repo: "meadow" };
  it("reads an organization's name, and opens the template with it as owner", () => {
    expect(parseOwner(" @our-farm ")).toBe("our-farm");
    expect(parseOwner("our farm")).toBeUndefined();
    expect(parseOwner("-farm")).toBeUndefined();
    expect(templateUrl("our-farm")).toBe("https://github.com/new?template_owner=rk-cycle-in&template_name=cycle-in-site-starter&visibility=public&owner=our-farm");
  });
  it("makes a join link that reads back as the same site, and nothing else", async () => {
    await fc.assert(
      fc.property(owner, repo, fc.constantFrom(app, "https://tenx.example.net/cycle-in/#item/x"), (o, r, base) => {
        const site = { owner: o, repo: r };
        const u = new URL(joinUrl(base, site));
        expect(u.hash).toBe("");
        expect([...u.searchParams.keys()]).toEqual(["join"]);
        expect(joinFrom(u.search)).toEqual(site);
      }),
    );
    expect(joinFrom("")).toBeUndefined();
    expect(joinFrom("?join=../../etc")).toBeUndefined();
    expect(joinFrom("?join=https://evil.example/x")).toBeUndefined();
  });
  it("writes the message with the join link and the site's address", () => {
    const m = inviteMessage(app, ours);
    expect(m).toContain("https://rk-cycle-in.github.io/cycle-in/?join=our-farm%2Fmeadow");
    expect(m).toContain("https://our-farm.github.io/meadow/");
    expect(m).toContain('join "our-farm"');
  });
});
