# ADR-0065: The QuickStart asks what you do, not for a skill
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan (*"the quick start isn't clear about skill and task and category what's being entered"*, and "A: what
  you do", from drawings, 2026-12-22); drafted by Claude; accepted by Ryan 2026-12-23
- Supersedes in part: [ADR-0048](0048-an-item-with-no-category-chosen-goes-in-general.md), that a skill is asked for
  first and is a category

## Context
cycle-in has two kinds of thing: what you do, and the category it belongs to. The QuickStart used four words for them.
*Skill* and *Category* were both categories; *What you do* and *Task* were both things to do. How they fitted
together was only shown on the last screen.

## Decision
**It asks three questions about one thing: what it is, how often, and what it's part of,** the same three as Add item,
in that order. Under each, the entry is shown as it will be on the list, with what isn't said yet left open.

- *Skill* isn't asked for. *Practice cello* in *Music* says it.
- A category is only ever the answer to *What's it part of?* Left, it's General, as ADR-0048 has it.
- A few common ones (Home, Health, Family, Music) are offered until someone has some of their own.
- *One time, or in parts?* goes. A morning and an evening are two things, and *Add another* starts in the same category.

## Alternatives considered
- **The skill first, made clearer:** still two kinds of category before the first thing to do.
- **The skill offered after:** another question for everyone, for a layer few need on the first day.

## Consequences
- **A category under another** (Cello under Music) isn't made in the QuickStart. It's made on the category's page.
- Two things in one category no longer share a group name (*Practice*, as the parts did). Add item has it under More.
- The skill label on a category stays, set from its page.
