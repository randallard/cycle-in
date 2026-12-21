// Story W1 (ADR-0035): reading a pasted site address, and the site from the log.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { MAX_AUTHOR, actionsUrl, authorFrom, buildUrl, pagesUrl, parseSite, repoUrl, settingsUrl, siteFrom, templateUrl } from "./site";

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
    expect(templateUrl()).toBe("https://github.com/new?template_owner=rk-cycle-in&template_name=cycle-in-site-starter");
    expect(settingsUrl(s)).toBe("https://github.com/Randallard/my-site/edit/main/site.yaml");
    expect(actionsUrl(s)).toBe("https://github.com/Randallard/my-site/actions");
    expect(buildUrl(s)).toBe("https://github.com/Randallard/my-site/actions/workflows/ci.yml");
    expect(pagesUrl(s)).toBe("https://randallard.github.io/my-site/");
  });
});

describe("the site in the log", () => {
  it("is the last good address; none clears it; a bad one is skipped", () => {
    expect(siteFrom([])).toBeUndefined();
    expect(siteFrom(["https://github.com/a/one", "https://github.com/a/two"])).toEqual({ owner: "a", repo: "two" });
    expect(siteFrom(["https://github.com/a/one", "nonsense"])).toEqual({ owner: "a", repo: "one" });
    expect(siteFrom(["https://github.com/a/one", undefined])).toBeUndefined();
  });
  it("keeps your name for posts from the site-set that set the site (ADR-0054)", () => {
    const set = (repo: string | undefined, author?: unknown) => ({ repo, author });
    const one = "https://github.com/a/one";
    expect(authorFrom([])).toBeUndefined();
    expect(authorFrom([set(one, "  Sam   Partner ")])).toBe("Sam Partner");
    expect(authorFrom([set(one, "Sam"), set(one)])).toBeUndefined();
    expect(authorFrom([set(one, "Sam"), set("nonsense", "Other")])).toBe("Sam");
    expect(authorFrom([set(one, "Sam"), set(undefined)])).toBeUndefined();
    expect(authorFrom([set(one, "x".repeat(MAX_AUTHOR + 1))])).toBeUndefined();
    expect(authorFrom([set(one, 7)])).toBeUndefined();
    const e: CycleEvent = { id: "a", at: "2026-12-20T10:00:00Z", v: 1, kind: "site-set", repo: one, author: "Sam" };
    expect(reduce([e]).postAuthor).toBe("Sam");
  });
  it("comes through the reducer, in event order whatever order they arrive in", () => {
    const ev = (id: string, at: string, repo?: string): CycleEvent => ({ id, at, v: 1, kind: "site-set", ...(repo !== undefined ? { repo } : {}) });
    const a = ev("a", "2026-12-14T10:00:00Z", "https://github.com/me/first");
    const b = ev("b", "2026-12-14T11:00:00Z", "https://me.github.io/second/");
    expect(reduce([b, a]).site).toEqual({ owner: "me", repo: "second" });
    expect(reduce([a, b, ev("c", "2026-12-14T12:00:00Z")]).site).toBeUndefined();
  });
});
