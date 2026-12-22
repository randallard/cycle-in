# ADR-0060: A category can be shared as a whole
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan (story S3: "Shared, and it says so", "Yes, as a suggestion", "One yes for all", from
  menus, 2026-12-22); drafted by Claude; accepted by Ryan 2026-12-22
- Supersedes in part: [ADR-0059](0059-a-shared-item-is-done-for-everyone-who-has-it.md), that items are
  only shared and accepted one by one, and that a category is never sent

## Context
ADR-0059 shares items one by one, so that nothing goes without a decision. Using it, Ryan looked at an
item in a category made for one errand, and wanted to share the lot. When a category is itself the thing
two people do together, choosing it is the decision, and asking again for each item adds nothing.

## Decision
**A category can be shared as a whole: its items now, and any added to it later.**

- **An item you add to a shared category, or move into it, is shared.** The form says so before you save.
  An item moved out stays shared until you stop it.
- **The category's name goes with it,** as a suggestion. The other person can put the items in any
  category of theirs.
- **One yes takes all of it,** later items too. An item they already have still asks, since saying yes
  changes its name and how often it's due.
- **It goes one way.** What the other person adds to their own category isn't shared back unless they
  share it. Items already shared stay done for both.
- **Categories under it aren't included.** Each is shared by its own choice.
- **Any item in it can still be stopped by itself, and stays stopped.** Stopping the category stops all its
  items.

Sharing a single item works as before.

## Alternatives considered
- **Asking for each new item:** nothing goes unnoticed, but it's the step this is meant to remove.
- **Only the items there now:** simple, but the next one added would be missed without a word.
- **Both ways, one category two people add to:** closer to a shared list, but their category may hold
  things of their own, which would go without a decision. Each person can share theirs.

## Consequences
- Something can be shared by adding it in the wrong place. The form's warning is the guard, and Stop
  sharing doesn't take back what was sent.
- The category's name is in the private repo's history for good.
- Every way of adding or moving an item has to follow this, not just Add item: the QuickStart, importing a
  video, and changing a category.
