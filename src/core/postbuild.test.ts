import { describe, expect, it } from "vitest";
import { buildOf, commitUrl, isCommit } from "./postbuild";

const run = (o: Record<string, unknown>) => ({ html_url: "https://github.com/me/site/actions/runs/1", path: ".github/workflows/ci.yml", ...o });

describe("a post's build", () => {
  it("is the site's CI run for the commit, building until it completes", () => {
    const other = { ...run({ status: "completed", conclusion: "success" }), path: ".github/workflows/docs-hygiene.yml", html_url: "https://github.com/me/site/actions/runs/2" };
    expect(buildOf({ workflow_runs: [other, run({ status: "in_progress", conclusion: null })] })).toEqual({ state: "building", url: "https://github.com/me/site/actions/runs/1" });
    expect(buildOf({ workflow_runs: [run({ status: "completed", conclusion: "success" })] })?.state).toBe("live");
    expect(buildOf({ workflow_runs: [run({ status: "completed", conclusion: "failure" })] })?.state).toBe("failed");
    expect(buildOf({ workflow_runs: [run({ status: "queued" })] })?.state).toBe("building");
  });
  it("is unknown when GitHub has none yet, or says something else", () => {
    expect(buildOf({ workflow_runs: [] })).toBeUndefined();
    expect(buildOf({ message: "Not Found" })).toBeUndefined();
    expect(buildOf(null)).toBeUndefined();
    expect(buildOf({ workflow_runs: [run({ status: "completed", html_url: "https://evil.example/x" })] })).toBeUndefined();
  });
  it("names a commit only by its full id", () => {
    expect(isCommit("a".repeat(40))).toBe(true);
    expect(isCommit("commit1")).toBe(false);
    expect(commitUrl({ owner: "me", repo: "site" }, "a".repeat(40))).toBe(`https://github.com/me/site/commit/${"a".repeat(40)}`);
  });
});
