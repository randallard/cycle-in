# 2026-12-14 (3): O8 and O10, What next? and moving to another device

Stories [O8 and O10](../stories.md), on `o8-what-next` (from `o7-backup-in-quickstart`, while #93
waits to merge). Built together: none of O8's quick starts existed, so the card would have had
nothing to open. O10 is the next in order and the smallest.

**O8, What next?** A card listing the quick starts that are built, each with a line on what it's
for, about how long it takes and what it needs, and **Start** (or **Again** once done). It shows:
- on the QuickStart's last screen, under **Go to my list**;
- on the board, once there's something in rotation, until **Put this away** or everything on it is
  done;
- from **What next?** in the top bar, always (with **Close**), even when put away.

Quick starts not built yet (O9 effort, O11 public site, O12 share) are listed in
`src/core/whatnext.ts` with `built: false` and left off the card; each goes on when it's built. A
tick comes from the log where it can tell (an effort exists, for O9) and otherwise from this
device's setting, `cycle-in.what-next` in `localStorage` (`{ done, dismissed }`), as K1's plan is.

**O10, another device.** Steps in the QuickStart's frame (*Another device* in the top bar, with Back
and Close): **Back up this device** (K1's backup; without a plan it sets the recommended one, and
says so first) or **I have a recent backup** → **On the other device** (open this address, skip the
background, I'll find my way, Import bundle… with the file; importing never removes anything) →
**Your photos too?** (only if this device has photos: Back up photos, then import that file there
too) → **That's it** (the devices don't keep each other up to date; import the newest backup).
**Done** ticks it. **Close** stops, and it stays on the card.

**Found on the way.**
- Three existing tests needed adjusting for a board with one more card: the QuickStart's last screen
  now has two headings; `done-time` looked for any button named "Start" and found the card's; the
  photo-contrast test read a pixel off-screen once the cards pushed the balance panel down. Each
  test now says what it means (first heading, exact name, scrolled into view).
- The card inside the QuickStart picked up the frosted background a second time; the frost rule now
  leaves it out there.

**Checks.** 293 unit (4 new: only built quick starts, ticks from settings and the log, when the
board shows it, reading the settings back), 100 e2e (6 new in `e2e/what-next.e2e.ts`). Ignoring Put
this away fails a unit test and an e2e test. Screenshots on a phone, both themes.

**Next:** Ryan tries it; then a PR, then O9 (start an effort), which needs R1.
