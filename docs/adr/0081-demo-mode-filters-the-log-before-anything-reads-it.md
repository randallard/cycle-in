# ADR-0081: Demo mode filters the log before anything reads it
- Status: Accepted
- Date: 2026-12-24
- Deciders: Ryan Khetlyr (with Claude)

## Context
Demo mode has to leave private things (ADR-0080) out of every screen: the board, History, the balance,
suggestions in forms, posts. A rule in each screen would be missed in the next one added.

## Decision
- **A pure filter, `demoEvents`, runs on the events before the reducer.** Everything drawn comes from
  what it returns. An event kind it doesn't know is left out.
- **What writes or tidies up reads the whole log:** backups, imports, and clearing saved posts' photos.
  Syncing shared items waits until demo mode is off.
- **It's a setting of this device,** never in the log. Switching it loads the page again, so nothing
  from before stays on the screen, and other open tabs follow.
- **It says it's on,** in a bar above every page, so nobody logs into a half-hidden board by mistake.
  The bar leads to the page that turns it off: two taps, so one stray tap on a stream shows nothing.
- **Private time is left out of the totals,** so they add up to what's showing.
- **An unfinished post or quick start is kept apart** in demo mode, so the real one is neither shown
  nor written over.

## Alternatives considered
- **Hide with CSS or in each screen.** The words would still be in the page, and new screens would leak.
- **A separate browser profile with made-up items.** Still right for showing sharing, but Ryan
  wants to show his own cycle-in.
- **A PIN to leave.** It would suggest a lock that isn't there. J1 is for things that need one.

## Consequences
- A property test checks, for any log, that no hidden name is in what demo mode reads. A new event
  kind doesn't pass the lint gate until the filter says what to do with it.
- What's done in demo mode is real, and goes in the log.
- The browser's own history and address suggestions can still name a private page visited before.
