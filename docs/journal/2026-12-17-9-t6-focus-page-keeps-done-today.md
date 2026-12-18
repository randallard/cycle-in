# 2026-12-17 (9): T6, the focus page keeps today's done items

Queue item 3 from Ryan's UAT run (finding 6): once an item is done for today it left the category's
focus page ("Caught up here for now"), and nothing there led to its log entries. Built on
`focus-done-today` in the `../cycle-in-wt-filter` worktree, branched from `history-filter-fits`
(PR #118, passed and waiting on CI), so it carries that fix until #118 merges.

**What.** Under the focus page's list, **Done today**: each item in the category whose latest Done
is today, by name, with the minutes logged against it today (`5m ›`, or `no time ›`). The whole row
is the link to the item's page (a 44 px target; the first build linked only the name, and on a
phone it didn't look tappable). Only on the focus page: the board's panels are left as they were,
since the finding was about the focus page and the board is meant to stay short. Story T6. No ADR:
nothing earlier decides what the focus page leaves out.

**How.** `doneOnDay(state, category, day)` in `core/donetime.ts`, reusing `minutesLogged`; archived
items and undone Dones drop out (an undone Done's retraction takes back `lastDoneDay`).
`panelFor` in `app.ts` renders the list when the panel is the focused category.

**Checked locally:** types, lint, 316 unit (two for `doneOnDay`), 136 e2e (new in
`done-time.e2e.ts`: Done on the focus page leaves the item in **Done today** with `5m ›` and the
undone item still listed, axe clean, the row opens the item, and the board shows no such list).

**Quick starts:** none walk the focus page. **Next:** Ryan reviews it on his phone; then queue item
4, History's "what happened" label, time of day and phone layout (finding 12).
