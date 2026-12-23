# ADR-0064: The QuickStart adds each thing as it's said
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan ("Add another, or finish", from a menu, 2026-12-22); drafted by Claude; accepted by Ryan 2026-12-23
- Supersedes in part: [ADR-0041](0041-the-quickstart-writes-only-events-another-screen-already-writes.md), which kept
  ADR-0024's rule that nothing is written until a last **Add these**

## Context
ADR-0024 wrote nothing until the review screen, so that backing out needed no undoing. That suited one pass with one
review. Now the QuickStart offers **Add another**, as many times as you like. Held to the end, a phone dropping the
page would lose all of them, and a button saying *Add it* that hadn't added it would be untrue.

## Decision
**Pressing *Add it* writes that thing to the log, there and then.**

- Until then, nothing said is written, and Back and Close lose nothing but the question being answered.
- After it, there's no going back over it in the QuickStart. It's changed or put away from its own page, like
  anything else.
- An effort (O9) is written with the first thing done for it, or by *Not yet*.
- It still writes only events another screen writes, and `written` is still pure.

## Alternatives considered
- **Keep it all to the end, saved in the browser meanwhile:** safe from a dropped page, but *Add it* wouldn't mean it.
- **Undo on the next screen:** a mistake is as easy to put right from the item's page.

## Consequences
- Closing after the first thing leaves it on the list, which is what someone would expect.
- The walk to a first item is shorter by a screen.
