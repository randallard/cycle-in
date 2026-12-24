# ADR-0080: What's private is marked in the log, and a mark covers everything that goes with it
- Status: Accepted
- Date: 2026-12-24
- Deciders: Ryan Khetlyr (with Claude)

## Context
Ryan wants to show and stream cycle-in without showing everything in it (story J2). An item or category has a name that
turns up in many places: check-ins, tags, moves, renames, saved posts, other people's check-ins.
J2 left open what a mark covers and where it's kept.

## Decision
- **Two events:** `item-private { itemId, private }` and `category-private { category, private }`. The
  last one wins. They reach every device in a backup, as a category's label does.
- **A category's mark covers** everything under it, and follows its renames. Merging a private
  category into another makes that one private.
- **What goes with a private thing is hidden too:** its time, check-ins, history and posts. Time that
  was ever in a private category stays hidden, even if corrected out of it. An item moved out shows,
  as if it had always been where it is now.
- **What's shared is always hidden,** with who it's shared with. They haven't agreed to be shown.
- **A background photo** carries its mark on the photo, and in the photos backup, since photos aren't
  in the log (ADR-0031).
- **Free text isn't checked.** The page where things are marked says so.

## Alternatives considered
- **Mark what may be shown** instead. Safer when something's forgotten, but every new item would be
  missing from a demo until it's marked. The page says plainly that anything not ticked will show.
- **Keep marks on the device.** Then each device could show what another hides.

## Consequences
- The marks don't encrypt anything. A backup holds the private things, and the marks beside them.
- Older copies of the app skip both events, so they show everything.
- Sharing can't be shown in demo mode. Showing it needs a separate browser profile with made-up items.
