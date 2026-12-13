# 2026-12-13 (30): M2, a new photo on each open and each day

Story [M2](../stories.md), on `m-what-moves-me`, after M1 (`159ef2f`). Numbered 30 because the
court laptop's session holds 2026-12-13-18 to -29 for Epic T today; Epic M takes -30 to -39.

**What it does.** A photo is chosen when the app opens, never the one shown last, when there's
another. It stays while moving around inside the app (board, History, an item's page), since only a
page load chooses again. An open app checks the day once a minute, and when its tab becomes visible
again, since a phone may sleep through midnight. On a new day it moves on. **Next photo** on the
board's top bar shows another on request; it appears once there's more than one photo. A photo just
added is shown at once. Removing the photo on show moves on to another.

**Where the choice lives.** Which photo shows is managed position (ADR-1017), so it's stored, never
derived from the photos: the shell keeps `{ id, day }` in `localStorage` (`cycle-in.backdrop-shown`),
so the next open knows what not to repeat. The choice itself is pure, `nextPhoto(ids, last, r)` in
`src/core/backdrop.ts`, with the random number passed in from the shell. Its properties: never the
last photo when there's another, always one of the photos, the same answer whatever order the store
returns them in, and every other photo reachable. M1's stand-in, "the newest photo", is gone.

**Tested with a fake clock.** The e2e test installs Playwright's clock at 21:00 on the 13th, adds
three photos, reloads four times (a new photo each time, never the one before, more than one seen),
moves to History and an item's page (unchanged), presses Next photo (changed), then fast-forwards
past midnight. The photo changes by itself and the stored day becomes the 14th.

**Tried in Chrome** (Ryan's browser, a dev server of its own on port 5199, three pet photos): the
photo just added showed at once; three reloads gave the dog and cat, the retriever, the pug, never
the one before; History kept the pug; Next photo moved on twice; Peek showed the pug framed on the
face tapped as its subject. With the page's `Date` moved a day ahead, the photo changed by itself
within a minute and the stored day became the 14th. Screenshots are on the private screenshots
page. **Found and fixed on the way:** three photos added the same day all read "Uploaded Dec 13,
2026" in the list, so their Subject… and Remove buttons had the same names. Each now shows its time
to the second. Also seen, not M2's: the board's own date ("Sun, Dec 13") doesn't change at midnight
in an open app, because the board only redraws on an event.

**Not M2's, found on the way:** `e2e/history-checkins.e2e.ts` (C5) fails when run between 12:00 and
12:25 local time. It builds its events around noon today, and its check-in at noon + 25 minutes is
still in the future in that window. It passes outside it. The session that wrote it had already
fixed it on its T4 branch (the fixture uses yesterday's noon unless it's past 13:00), not yet merged.

**Checks.** 228 unit, 52 e2e; the C5 test aside, all green (run at 12:09). Lint, casts, docs hygiene.

**Next:** M3, "Let's pick a background" in the QuickStart, with the 13 examples in
`public/backgrounds/`, then M4 (export and import carry the photos), then R1.
