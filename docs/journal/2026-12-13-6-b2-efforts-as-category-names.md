# 2026-12-13 (3): B2 built, efforts as category names with a parent and a label

Ryan approved [ADR-0025](../adr/0025-efforts-are-category-names-with-a-parent-and-a-label.md)
(*"25 is good"*), and this builds it. The compromise was his choice over a tree with ids (see the
walkthrough's journal, [2026-12-13 (1)](2026-12-13-1-quickstart-walkthrough.md)).

## What changed
- **Events** (`src/core/events.ts`): `category-placed { category, parent? }`,
  `category-labeled { category, label? }`, `category-renamed { from, to }`. The label is
  optional in the event (the ADR says so too, settled before it was first committed), so "none" on the screen clears a label the
  same way a placement with no parent makes a category top level.
- **The table** (`src/core/categories.ts`, `buildCategories`): folded in `(at, id)` order, last one
  wins. Names are trimmed and at most 60 characters, or the event is skipped. A placement that
  would loop is ignored, and a final pass drops any loop a merge-by-rename closes. A rename back
  to an old name makes it current again.
- **State** (`State.categories`): the reducer applies renames to item and log-entry categories, so
  the board, history and selection all read current names with no change of their own.
- **Rollup** (`minutesByCategoryTree`): a category's minutes plus everything under it.
  `minutesByCategory` and the balance bar stay per category, so the day's split doesn't count
  anything twice.
- **Screen:** a category's focus page has **Label**, **Put under** (never itself or anything under
  it) and **Name**. Its panel shows the label, "under <parent>", totals that include what's under
  it, and "Includes …" with its own minutes for today.

## Checked
- `src/core/categories.test.ts`, 9 tests: order of arrival doesn't matter (a real shuffle), no loop
  or self-parent from any events, aliases always point straight at a current name, a rename to a new
  name and back leaves the table as it was, rolled-up minutes equal the subtree's sum, plus examples
  (Musicianship → Cello, a typo merge, bad payloads skipped, clearing).
- `e2e/efforts.e2e.ts`: Celo labeled a skill, put under Musicianship and renamed Cello in one save;
  Musicianship then shows 30 minutes, "Includes Cello" and its own 10; it survives a reload. And the
  parent list never offers a loop. An axe check covers the focus page with the form.
- 169 unit, 36 e2e; efforts and a11y clean on 3 repeat runs. One cast registered (a malformed
  payload in a test).

## Next
Ryan tries it on the dev server, then commit and PR. Then R1, the research notebook.
