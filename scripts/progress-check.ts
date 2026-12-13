/// <reference types="node" />
/**
 * Progress never goes in the repo (story D5). A user's progress lives in their browser's IndexedDB,
 * and the only way it leaves is **Export events**, a JSON bundle tagged
 * `"format": "cycle-in-events"`. This check fails if any committed file is such a bundle, so a fork
 * of cycle-in (or of an effort repo, D1) never carries someone else's history.
 *
 * Test fixtures under `src/` are allowed. Code that builds a bundle inline (the e2e specs) isn't
 * JSON, so it isn't matched.
 *
 *   node scripts/progress-check.ts    # exit 1 if a committed file is an event export
 */
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
/** Keep in step with `BUNDLE_FORMAT` in `src/core/bundle.ts`. */
const BUNDLE_FORMAT = "cycle-in-events";
const ALLOWED_PREFIX = "src/";
/** An export is text; anything bigger than this is a media file, not a bundle worth parsing. */
const MAX_BYTES = 64 * 1024 * 1024;

function isExport(text: string): boolean {
  if (!text.trimStart().startsWith("{")) return false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return false;
  }
  return (
    typeof parsed === "object" &&
    parsed !== null &&
    "format" in parsed &&
    parsed.format === BUNDLE_FORMAT
  );
}

const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  .split("\0")
  .filter((f) => f !== "");

const found = tracked.filter((file) => {
  if (file.startsWith(ALLOWED_PREFIX)) return false;
  const path = join(root, file);
  let size: number;
  try {
    size = statSync(path).size;
  } catch {
    return false; // deleted in the working tree but still in the index
  }
  return size <= MAX_BYTES && isExport(readFileSync(path, "utf8"));
});

if (found.length > 0) {
  console.error(
    `Progress is committed. These files are cycle-in event exports ("format": "${BUNDLE_FORMAT}"):`,
  );
  for (const f of found) console.error(`  ${f}`);
  console.error(
    "Progress lives in the browser, never in the repo (story D5). Remove them with `git rm --cached`.",
  );
  process.exit(1);
}
console.log(`progress check: ${String(tracked.length)} tracked files, no event exports`);
