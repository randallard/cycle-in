# ADR-0059: A shared item is done for everyone who has it
- Status: Superseded by [ADR-0060](0060-a-category-can-be-shared-as-a-whole.md) in part: a category can also be shared as a whole, with its name; and by [ADR-0063](0063-an-items-how-to-goes-with-it.md) in part: an item's how-to goes too; the rest stands
- Date: 2026-12-22
- Deciders: Ryan (story S2: "Item by item", "Done for both, with a name", "Only when it was last
  done", "Who, when, minutes and notes", "Either of you, for both", "They accept it", from menus,
  2026-12-22); drafted by Claude; accepted by Ryan 2026-12-22

## Context
ADR-0058 says how shared items travel. This says what sharing one means.

## Decision
**A shared item is one item that both people have: when either does it, it's done for both.**

- **Chosen item by item**, with Share on the item's page. Nothing else is ever sent.
- **The other person accepts it** ("Ryan shared Dishes") and picks a category for it, or says no.
- **What goes when it's first shared:** its name, how often it's due, and when it was last done.
  Earlier check-ins stay private.
- **What goes from then on:** each check-in's who, when, minutes and notes; undoing or correcting one;
  and changes to the name or how often it's due. Either person can change those for both, and the
  latest change wins.
- **What stays each person's own:** its category and tags, holding it, dismissing it for today, and
  archiving it.
- **Someone else's minutes don't count in your balance.** History shows them under their name.

## Alternatives considered
- **Sharing a whole category:** less to do each time, but anything added to it later would be shared
  without a decision. Ryan chose item by item.
- **Each keeps their own done:** right for practice, wrong for dishes.
- **Notes private unless ticked:** safer, but Ryan chose to send everything on the check-in.

## Consequences
- The check-in form for a shared item has to say that its notes and minutes go to the other person.
- "Latest" is by each device's clock, so a device with a wrong clock can win or lose a change wrongly.
- Every total that feeds the balance has to leave out other people's check-ins.
