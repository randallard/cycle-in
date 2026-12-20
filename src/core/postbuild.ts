// A post's build on GitHub, for its details (Ryan, 2026-12-20: "in the success thing it should have a
// 'more' … where people can easily go to the ci … or to the deployed post"). Pure.
import type { Site } from "./site";
import { repoUrl } from "./site";

/** The run that builds and deploys a commit, as far as cycle-in can tell. */
export interface Build {
  state: "building" | "live" | "failed";
  /** The run's page on GitHub, where Pages shows the address once it's deployed. */
  url: string;
}

export const isCommit = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{40}$/.test(s);

export const commitUrl = (s: Site, sha: string): string => `${repoUrl(s)}/commit/${sha}`;

/** The build from GitHub's list of runs for a commit: the site's CI if it's there, else the first. */
export function buildOf(runs: unknown): Build | undefined {
  const list: unknown = typeof runs === "object" && runs !== null ? Reflect.get(runs, "workflow_runs") : undefined;
  if (!Array.isArray(list)) return undefined;
  const all = list.filter((r): r is object => typeof r === "object" && r !== null);
  const path = (r: object): string => String(Reflect.get(r, "path") ?? "");
  const run = all.find((r) => path(r).endsWith("/ci.yml")) ?? all[0];
  if (run === undefined) return undefined;
  const url: unknown = Reflect.get(run, "html_url");
  if (typeof url !== "string" || !url.startsWith("https://github.com/")) return undefined;
  const status: unknown = Reflect.get(run, "status");
  const conclusion: unknown = Reflect.get(run, "conclusion");
  if (status !== "completed") return { state: "building", url };
  return { state: conclusion === "success" ? "live" : "failed", url };
}
