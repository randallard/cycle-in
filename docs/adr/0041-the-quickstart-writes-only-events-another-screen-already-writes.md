# ADR-0041: The QuickStart writes only events another screen already writes
- Status: Superseded by [ADR-0048](0048-an-item-with-no-category-chosen-goes-in-general.md) in part: which category a task goes in; and by [ADR-0064](0064-the-quickstart-adds-each-thing-as-its-said.md) in part: nothing written until the end; the rest stands
- Date: 2026-12-14
- Deciders: Ryan (story O9, "go straight to tasks for now", 2026-12-14); drafted by Claude; accepted by Ryan 2026-12-14
- Supersedes: [ADR-0024](0024-the-quickstart-writes-only-what-the-add-form-and-c2-already-write.md), once accepted

## Context
ADR-0024 decided the QuickStart writes only what the add form and C2 already write: `item-added`
and `loop-step-set`. Story O9 ([stories](../stories.md)) starts an effort from the same walkthrough:
it names the effort, puts categories already in use under it, and adds a first task under it. An
effort is a category name with a label and children (ADR-0025), written by the focus page's arrange
form as `category-labeled` and `category-placed`. ADR-0024's rule, as written, doesn't allow those.

## Decision
Everything in ADR-0024 stands (one reducer, a pure `plan`, nothing written until **Add these**,
"seen" as a browser setting), with its rule widened:
- **The QuickStart writes only events another screen already writes,** and adds no new event kinds.
  Today that is the add form's `item-added`, C2's `loop-step-set`, and B2's arrange form's
  `category-labeled` and `category-placed`.
- **Starting an effort (O9)** plans, in order: the effort's label (`category-labeled`, `effort`);
  each chosen category under it (`category-placed`); and the first task's category under it, if
  there is a task and its name isn't the effort's. Then the task's items, as before. Writing the
  arrangement first means the items are under the effort as soon as they appear.
- `plan` returns these as `Planned.arrange`. For the core walkthrough it is always empty.

## Alternatives considered
- **The effort as the task's category** (no placement): fewer events, but a task in parts would
  mix its parts into the effort's own list, and B2's tree is how efforts hold things.
- **A new "effort-started" event:** a record of the walkthrough, which ADR-0024 already turned
  down for the same reasons.

## Consequences
- O9's review screen lists the arrangement as well as the items ("Staying limber, a new effort";
  "Yoga goes under Staying limber").
- Later quick starts follow the same rule: R1's events, once accepted, become writable from O9's
  "Research it first".
- When this is accepted, ADR-0024's status becomes "Superseded by ADR-0041".
