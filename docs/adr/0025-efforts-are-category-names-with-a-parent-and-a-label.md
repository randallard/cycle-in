# ADR-0025: Efforts are category names with a parent and a label, not a new tree
- Status: Accepted
- Date: 2026-12-13
- Deciders: Ryan (story B2, reshaped 2026-12-13); drafted by Claude

## Context
Story B2 ([stories](../stories.md)): Ryan wants efforts (things he works on, like musicianship) to
be parents of skills (things he practises, like cello), wants the arrangement to change as things
grow (*"flow and breathe and become"*), and wants it all to come back to how time is spent.

Today a category is only a name. `ItemSeed`, `ItemState` and `LogEntryState` each carry
`category: string` (and an optional `subCategory`), and nothing stores a category on its own.
Two ways to add a hierarchy were weighed on 2026-12-13:
- **A tree of categories with ids.** Items and log entries would point at an id. That changes the
  core types, the `item-added`, `item-recategorized` and `time-logged` events, `reduce`, `rollup`,
  `select`, the screens, bundles and about 34 test sites. Old events keep their names forever, so
  every read would translate them. Two devices that each create "Cello" offline would make two.
- **Events about category names.** Nothing that exists changes. Older copies of the app already
  count and skip event kinds they don't know (`reduce.ts`), so sync stays safe both ways.

Ryan asked how much the tree would change and whether there was a compromise, and chose the
second.

## Decision
**1. A category stays a name, and three new events describe names:**
- `category-placed { category, parent? }` puts a category under another. No `parent` makes it top
  level again.
- `category-labeled { category, label? }`, where `label` is `"skill"` or `"effort"`. No `label`
  clears it. A category with no label shows as a plain category, as all of today's do.
- `category-renamed { from, to }` is an **alias**: old events keep the old name, and everything
  reads it as the new one. Renaming onto a name that already exists merges the two (how a typo is
  fixed). Renaming back undoes the alias.

**2. The reducer derives a category table,** `State.categories`, keyed by the current name:
parent, label and the aliases that lead to it. Events apply in `(at, id)` order, last one wins,
as for `loop-step-set` (ADR-0023). Rules:
- A placement that would make a loop (A under B under A), or put a category under itself, is
  ignored.
- Names are trimmed, non-empty and at most 60 characters (the walkthrough's `MAX_CATEGORY`).
  An event that breaks this is skipped, not trusted.
- A name can be placed, labeled or renamed before any item uses it, so an effort can exist with
  nothing under it yet.

**3. Sub-categories don't change.** They stay the level under a category, so Musicianship → Cello
→ Bowing works with no new event. A sub-category can't be placed on its own.

**4. Time adds up through parents.** A new rollup gives each category its own minutes plus its
descendants', for the same periods as today (day, week, month). `minutesByCategory` and the
board's selection (`select.ts`) are unchanged; R5 is where selection starts using the tree.

**5. The screens:** a category's page gains **Label** (skill, effort or none), **Put under**
(a parent, or top level) and **Rename**. Totals show the rolled-up minutes, with the category's
own minutes alongside.

**6. Tests:** the table is a pure function of the event set and is property-tested. Any order of
the same events gives the same table. No sequence of placements makes a loop. A rename followed by
renaming back leaves the table as it was. Rolled-up minutes equal the sum of their own minutes over
the subtree.

## Alternatives considered
- **A tree with ids** (above): the cleanest model, but a migration of the whole core, with a real
  risk to existing data and to sync between devices. These events translate cleanly into ids if
  that is ever needed.
- **Encode the path in the name** ("Musicianship/Cello"): no new events, but moving a category
  means recategorizing every item and rewriting every log entry's name, and old entries can't be
  rewritten in an append-only log.
- **Labels only, no parents:** smaller, but it misses "efforts as parents of skills".

## Consequences
- Two categories can't share a name. Ryan would write "Cello technique", not "Technique" under two
  parents.
- A merge by rename can't be split apart later. Renaming back restores the old name for the old
  events, but the items recategorized after the merge stay where they went.
- Bundles carry the new events like any others. An older app that imports them skips them and
  shows the categories flat.
- Later stories key their own events by category name the same way (R1's research, R4's last
  review), and follow aliases.
- **Promotion condition:** revisit if shared names or renames start to hurt in practice, or if
  effort repos (Epic D) need a stable id that a name can't give.
