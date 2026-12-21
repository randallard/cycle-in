# 2026-12-20 (13): W19, your name on posts

Story W19's two halves, after the W18–W20 stories (#152).

**cycle-in-site** (its #17, ADR-0016, journal 6): `format: 2` is format 1 plus an optional `author`,
which signs the byline and feed entries. Released as `v1.1.0`, and `v1` moved to it. The starter's
site rebuilt and deployed on it.

**cycle-in** ([ADR-0054](../adr/0054-your-name-for-posts-rides-on-the-site-set-event.md), accepted by Ryan):
- O11's address step has **Your name on posts (optional)**, with a line saying what it's for. It's
  saved on the same `site-set` as the address. The reducer keeps it as `state.postAuthor`, from the
  `site-set` that set the site.
- `postMarkdown` writes `format: 2` and `author` only with a name, otherwise format 1 as before.
  The header property now covers both.
- **A bug found by the e2e test, fixed:** an unfinished post's preview kept the text written
  earlier, so after the name was taken off, continuing it would still have committed the old name.
  A preview now records the name it was written with, and is rewritten with the same folder and
  date when shown with a different one. The test failed before the fix, with `format: 2` still
  there.

**Ryan passed it**, so it's in its PR with auto-merge on. After it: W20 (more than one site), then W18's quick start.
