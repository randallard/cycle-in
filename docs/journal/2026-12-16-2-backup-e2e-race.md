# 2026-12-16 (2): the backup e2e flake was a lost write

`e2e/backup.e2e.ts`'s once-a-day test failed once in CI on 12-14 (#100) and passed on re-run.
PROGRESS said to fix it if it flaked again. It failed on #101 twice (light, then dark) and on the
docs-only #104, so it was no longer passing on re-run.

**Cause.** The store's `append` resolved when IndexedDB's `put` request succeeded, which is
before its transaction commits. The test adds an item and reloads at once. In that gap the
reload dropped the write, so the next day there was no change to report. In use, closing the
tab right after an action could lose that action the same way.

**Fix.** `append` now resolves on the transaction's `complete` (and rejects on `error` or
`abort`). The app re-renders only after `append` resolves, so the test now waits for the new
item to show before reloading.

**Checked locally:** lint, types, 309 unit tests, the backup e2e file 10 times in each scheme
(80 of 80), and the full e2e suite (116 of 116).
