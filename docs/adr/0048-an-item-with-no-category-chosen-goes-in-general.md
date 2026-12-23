# ADR-0048: An item with no category chosen goes in General, an ordinary category
- Status: Superseded by [ADR-0065](0065-the-quickstart-asks-what-you-do-not-for-a-skill.md) in part: a skill asked for first; the rest stands
- Date: 2026-12-18
- Deciders: Ryan (UAT findings 5 and 22: *"ask about the category and allow Skip to assign later -
  not create one of the same name - we could have a general or none category of that's easier to
  implement"*); drafted by Claude; accepted by Ryan
  2026-12-18, after trying it on his phone
- Supersedes: [ADR-0041](0041-the-quickstart-writes-only-events-another-screen-already-writes.md)
  in part (a task's category is no longer named after the task, and a skill is a category first)

## Context
The QuickStart puts a task in a category named after the task (ADR-0024, kept by ADR-0041). Ryan
hit it twice: "Walk the puppy" became a category of its own, and "Practice", entered after the
skill "Cello", became a category unrelated to Cello, so practice time never reached it.

Every item and log entry has a category, a non-empty name (ADR-0025). The balance, the board's
selection, History, colours and the focus page all group by it. `item-recategorized` exists as an
event, but no screen writes it, so today an item can't be moved at all.

## Decision
- **A skill is a category, and the QuickStart asks what you do for it.** "Cello", then "What do you
  do to work on Cello?": Practice, whose items (one, or one per part) go in Cello. Skipping that
  makes one item named after the skill, in its category, as now.
- **Anything else is asked what it's part of,** offering categories already in use, the new skill's
  included, then a new name. A category is never named after the task. An effort's first task (O9)
  goes in the effort itself, with no placement of its own.
- **A task in parts keeps its name as the parts' sub-category** (Cello · Practice), since the parts
  are the items and the name would otherwise be lost.
- **Skip puts it in `General`,** an ordinary category name written in the item like any other. No
  new event kinds, no optional field, and nothing in the core treats it specially.
- **An item's page gains Change category…,** which writes `item-recategorized`. It offers to bring
  the item's logged time along, on unless unticked, as `log-corrected` events with the new category.
- **The add form's category may be left blank,** which also means General.

## Alternatives considered
- **No category at all** (an absent or empty one): says exactly what's true, but every reader of a
  category needs a case for it, and an older copy of cycle-in importing the log would show a
  blank-named category.
- **Offer only the skill just named, and keep the task's own name otherwise:** fixes Cello then
  Practice, not "Walk the puppy".

## Consequences
- Items in General share one slice of the balance until they're moved.
- General can be renamed, like any category. The next skipped item then follows the rename, since a
  rename is an alias (ADR-0025).
- Items already in a category of their own name aren't changed; Change category… moves them.
