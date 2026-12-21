import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { keyFor, newKeyUrl, parseKey, parseStoredKeys, refusal, sameAddress, withKey } from "./sitekey";

const site = { owner: "someone", repo: "my-site" };
const KEY = `github_pat_${"A1b2".repeat(20)}`;

describe("a pasted key", () => {
  it("is a fine-grained one, with space around it trimmed", () => {
    expect(parseKey(`  ${KEY}\n`)).toEqual({ ok: true, key: KEY });
  });
  it("is refused when classic, cut short, or empty, and says why", async () => {
    const classic = parseKey(`ghp_${"a".repeat(36)}`);
    expect(classic.ok ? "" : classic.error).toContain("classic");
    expect(parseKey("github_pat_abc")).toMatchObject({ ok: false });
    expect(parseKey(" ")).toEqual({ ok: false, error: "Paste the key first." });
    await fc.assert(fc.property(fc.string(), (s) => {
      const r = parseKey(s);
      if (r.ok) expect(r.key.startsWith("github_pat_")).toBe(true);
    }));
  });
});

describe("the stored keys", () => {
  it("are used only for the site each was saved for; one stored before W20 is a list of one", () => {
    const stored = parseStoredKeys(JSON.stringify({ repo: "Someone/My-Site", key: KEY }));
    expect(keyFor(stored, site)).toBe(KEY);
    expect(keyFor(stored, { owner: "someone", repo: "other" })).toBeUndefined();
    expect(keyFor(stored, undefined)).toBeUndefined();
    expect(parseStoredKeys("{")).toEqual([]);
    expect(parseStoredKeys(undefined)).toEqual([]);
    expect(parseStoredKeys(JSON.stringify({ repo: "a/b", key: "ghp_x" }))).toEqual([]);
  });

  it("keep one per site (W20): saving replaces that site's, and forgetting takes only it off", () => {
    const other = { owner: "us", repo: "ours" };
    const OTHER = `${KEY}x`;
    let keys = withKey(withKey([], site, KEY), other, OTHER);
    expect(parseStoredKeys(JSON.stringify(keys))).toEqual(keys);
    expect([keyFor(keys, site), keyFor(keys, other)]).toEqual([KEY, OTHER]);
    keys = withKey(keys, { owner: "SOMEONE", repo: "my-site" }, OTHER);
    expect(keys.length).toBe(2);
    expect(keyFor(keys, site)).toBe(OTHER);
    keys = withKey(keys, site);
    expect([keyFor(keys, site), keyFor(keys, other)]).toEqual([undefined, OTHER]);
  });
});

it("is refused at the address the site's own pages are on", () => {
  expect(sameAddress("https://someone.github.io/cycle-in/", site)).toBe(true);
  expect(sameAddress("https://SOMEONE.github.io/cycle-in/#history", site)).toBe(true);
  expect(sameAddress("https://ab-cycle-in.github.io/cycle-in/", site)).toBe(false);
});

it("GitHub's new-key page is filled in for this site, as far as it allows", () => {
  const u = new URL(newKeyUrl(site));
  expect(u.origin + u.pathname).toBe("https://github.com/settings/personal-access-tokens/new");
  expect(Object.fromEntries(u.searchParams)).toMatchObject({ target_name: "someone", contents: "write", expires_in: "90", name: "cycle-in to my-site" });
  expect(u.searchParams.get("name")?.length).toBeLessThanOrEqual(40);
  expect(new URL(newKeyUrl({ owner: "a", repo: "x".repeat(60) })).searchParams.get("name")?.length).toBe(40);
});

it("GitHub's refusals say what to do", () => {
  expect(refusal(401, site)).toContain("expired");
  expect(refusal(404, site)).toContain("someone/my-site");
  expect(refusal(0, site)).toContain("online");
});
