# 2026-12-22 (3): S2 part 1, what sharing means, in the core

`src/core/shared.ts`, with four new event kinds. No screens and no syncing yet, so nothing in the app
shares anything.

## How it works

- **The item keeps its id on both sides.** Accepting one is an `item-added` with their item's id and
  your category, and an `item-shared`, so your check-ins go back. No is `share-declined`.
- **`outgoing(events, me)`** builds what may leave, field by field, from events made while the item was
  shared. Categories, tags and links are never read into it. It lists every event kind, and lint fails
  on a new one until it's decided.
- **`receive(events, arrived)`** checks what came and gives the `shared-received` events to add. The same
  thing twice, or your own facts back, add nothing.
- **`foldShared`** runs after your own events. The latest name and cadence win, and the latest day anyone
  did it is when it was last done (`lastDoneBy` says who, if it wasn't you).
- **Others' check-ins are in `sharedCheckins`, never in `logEntries`.** Every balance and total reads
  `logEntries`, so none can count them.

## Choices ADR-0059 left open

- **An undo reaches the other person,** and what was undone isn't sent. Only its maker can undo it.
- **Ending a share says so (`stop`),** so an offer nobody has answered goes away.
- **Links and reps aren't sent.** The ADR lists who, when, minutes and notes.

## Known limits

- A Done from before the share, undone after it, stays as "last done" for the other person.
- An item paused and shared again keeps what each side changed in between until someone changes it again.

## Tests

500 random histories of two people, synced part way and again at the end, agree on the name, cadence and
last day done, in any order. Your own time is the same with or without the other person. Nothing about an
unshared item, a category, a tag or a link is ever in what's sent. Five deliberate breaks were each
caught: an older rename winning, undoing someone else's, sending unshared Dones, sending what was taken
back, and taking your own facts as theirs.
