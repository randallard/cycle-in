# 2026-12-23 (40): design pass on the item's page

Ryan's ask (2026-12-22): go through the stories with the design skill and a browser, one at a time, so
each is easy and plain to get right. The tenx session has the board; this session has the item's page
(`renderItemDetail` and what only it uses). Tenx owns the top bar, `statusHtml`, `doneControl`,
`doneMenuFor` and `verbsFor`, and is making Done one plain button (its ADR-0066).

**Found** (headless Chromium, 390 and 1280 wide, light and dark, made-up items):
1. Ten buttons of equal weight in one row (Done, Start, Hold on list, Log time…, four Change/Write…,
   Create a post…, Share…, Archive), four rows deep on a phone. Nothing says which matter.
2. Two forms that log time: Log time… (minutes required, note, tags) and the log panel's Add check-in…
   (link, note, minutes), with an all-caps hint, *attaches to this item · a link, a note, both or neither*.
3. An all-caps *ITEM* label over the name, which the top bar already says.
4. The category, how-to and log forms were cramped inline rows with labels to the left
   (*category [home]*, *how to do it*), unlike Add item's questions.
5. Visits listed every open, Start and finish, often twice in the same minute, in ISO dates, always open.

**Ryan chose:** group the buttons; one form for logging; fold Visits away.

**Built** on `design-item` (worktree `~/Development/cycle-in-wt-design-item`, from `137f16e`):
- Three rows. **Done, Start, Log time…** big. **Change** · How often… · Category… · How-to… (each keeps
  its full name for screen readers, e.g. *Change category…*). Then quiet links: Hold on list, Share…,
  Create a post…, Archive. A form opens under the row it came from, in a box.
- **One log form** ([ADR-0071](../adr/0071-an-items-page-logs-time-and-notes-with-one-form.md)): How
  many minutes?, A note, A link, Tags under More; Save / Cancel. Add check-in… is gone; the panel is
  *Time and notes*.
- **Change category…** asks *What's it part of?* with Add item's picks (tenx's `partOfHtml`, now
  exported with an optional intro line), and keeps *bring what it logged along*. Save, not Change.
- **How-to** asks *How do you do it?* above the box, with the sharing line in plain case.
- **Visits** is a closed *Visits* section, dates as `Dec 23`. Steps reads Steps / Go here / Loop this.
- The *ITEM* label is gone.
- CSS is one block after `.detail .allverbs`, scoped to `.item-detail`, `.item-log` and `.item-visits`.
- e2e: tests that used Add check-in…, Save check-in, *how to do it*, the category form's Change and
  the visits heading are updated. 429 unit, 396 e2e (light, dark, pixel) pass.

Not touched here: the log list's dates and *edit* buttons, which History's PR (#174) changes in
`itemLogList`. Once #174 merges, merge main in.

**Next:** Ryan checks it (preview on the tailnet). Then commit, PR, and tell tenx. Tell tenx that
`partOfHtml` is exported, and that PROGRESS/stories may want the new labels.

When merging main (tenx's notes): the QuickStart PR (#173) gives `partOfHtml` a third argument, `ideas`,
so the intro becomes the fourth (`partOfHtml(cats, item.category, [], "")`). The board PR makes
`doneControl` one plain button and removes `doneMenuFor`, so drop that call from the item's page. The
status line after a Done sits at the foot of the screen (ADR-0066); nothing here is fixed to the bottom.
