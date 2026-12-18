# 2026-12-18 (2): O14, the QuickStart asks what a task is part of

Queue item 5 (UAT findings 5 and 22), on `o14-what-its-part-of`, on top of T7 (#124). Built before
ADR-0048 is accepted, so Ryan can try it first (*"Sounds good yes to all"*).

- **`walk`** gains `skill-do`, `skill-shape`, `skill-parts` and `part-of`. A skill is a category; what's
  done for it goes in it, one item per part. Skipping that ("Just Cello") is one item, as before.
- **`plan`** never names a category after a task: it's the skill, the effort, what was chosen, or
  `GENERAL`. A property test checks that over random walks.
- **In parts, the task's name becomes the sub-category.** It used to survive only as the category.
- **Start an effort (O9):** the first task goes in the effort, not in a category of its own under it.
- **Change category…** on the item's page (`core/move.ts`): `item-recategorized`, and a
  `log-corrected` for each entry the item has in its old category, removed ones included, unless
  unticked. History then shows "farm (was General)".
- **Add item… and Import video…** can leave the category blank (General).

**Checked locally:** types, lint, casts, 330 unit, 144 e2e.

**Accepted:** Ryan tried it on his phone and accepted ADR-0048 the same day; ADR-0041 is superseded
in part.

**Next:** queue item 6, W10 (its ADR first). Open: whether the board should point out items still in General.
