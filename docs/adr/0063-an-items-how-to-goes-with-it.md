# ADR-0063: An item's how-to goes with it
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan (story S4, "Anyone you give the item to", from a menu, 2026-12-22); drafted by Claude; accepted by Ryan 2026-12-22
- Supersedes in part: [ADR-0059](0059-a-shared-item-is-done-for-everyone-who-has-it.md) and
  [ADR-0061](0061-a-list-is-handed-over-in-a-link.md), on what goes with an item

## Context
Whoever does a chore needs to know how: *two scoops, bag in the pantry*. An item has nowhere to say so. What
ADR-0059 sends of a shared item, and ADR-0061 of a handed-over one, is its name and how often.

## Decision
**An item can have a how-to, up to 300 characters, and it goes to anyone the item is given to.**

- **It's part of the item,** shown on its page and under its name in its ⋯ menu.
- **Shared, it's the same for both.** Either person can change it, and the latest change wins, as with its name.
- **Handed over, it's a copy,** like the rest of the list.
- **The form says who will see it** before it's saved, on an item that's shared.

## Alternatives considered
- **Only in handed-over lists:** the partner who shares the chore needs it as much.
- **Private unless ticked:** safer, but a how-to is written for whoever does the chore, and an unticked one
  would leave them guessing. What's only for you can go in a check-in's note.

## Consequences
- **A how-to can say where a key is, or that a house is empty.** In a handed-over list, anyone with the link
  can read it, so that screen shows each how-to before it's sent.
- Links get longer. A list of ten with long how-tos can pass what some apps carry, and the screen says so.
- A how-to written before an item is shared goes when it's shared, so sharing has to show it first.
