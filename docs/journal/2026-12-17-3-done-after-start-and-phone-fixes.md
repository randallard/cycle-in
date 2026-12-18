# 2026-12-17 (3): Done after Start, Done's tick, and phone fixes

From Ryan's phone run on production (Chrome on iPhone). Branch `phone-run-fixes`, worktree
`../cycle-in-wt-fixes`, not committed yet (waiting on Ryan's check).

**What happened.** His backups show it: Start on "Take Beatrice around the property" at 12:39, Done
at 1:14 (logged 5m), Done again at 1:15 (logged nothing: minutes already logged that day), then the
5m entry removed and put back. He'd watched the button, not the status line at the top, so Done
seemed to do nothing, and he pressed it again.

**Changes.**
- **A plain Done after Start logs the time since it** ([ADR-0045](../adr/0045-a-plain-done-after-start-logs-the-time-since-it.md),
  accepted by Ryan; supersedes ADR-0028's plain-Done rule only). Same minutes as the menu's "since
  Start", capped at 3 hours as before.
- **Done shows "Done ✓" on itself for 1.5 s** after a Done (`ui.doneFlash`, `DONE_FLASH_MS`). The
  status line still says what was logged; on a phone it can be off screen.
- **"Time-option" is gone from the item page** (its top bar, the label above the name, the
  not-found text and the check-in form's "attaches to"). It was the app's early internal name for an
  item; the rest of the app says "item".
- **Panel headings keep their words whole.** At phone width "visits" broke into "visit / s": the
  heading shrank in its flex row and `overflow-wrap: anywhere` split it. The heading no longer
  shrinks, and what's beside it wraps underneath.

- **A tap anywhere on an item's row in History opens the item.** Rows carry `data-row-href`; the
  app's click handler follows it unless the tap was on a link, button or field. The name stays the
  real link for keyboard and screen readers.

- **No field makes a phone zoom.** Pasting a photo link in Background… zoomed Ryan's page and it
  stayed zoomed: iOS browsers zoom on focus when a field's text is under 16px, and 18 fields were
  12.8–13.6px. On touch screens (`pointer: coarse`) every text box, menu and text area is now at
  least 16px; the viewport still allows pinch zoom, which accessibility needs.
  `e2e/phone-zoom.e2e.ts` opens each view with a field at 390 px with touch and fails on any field
  under 16px (it listed all 18 before the change).

- **The Background dialog fits a phone.** Its height was capped at `100vh`, which on a phone is the
  screen with the browser's bars hidden, so after setting a subject the title sat against the top
  with no padding and Close scrolled out of reach. It's now `100dvh` (with `vh` as the fallback),
  and the title row with Close is sticky, padded, at the top. An e2e at 390×664 scrolls the dialog
  to the bottom and checks Close is on screen and the title keeps its padding (it fails without the
  sticky head).

- **Pull past either end to peek.** Ryan: pulling the page down when it's already at the top
  should do what Peek does, then *"same when scrolling the other way and already at the bottom"*. One finger, starting with the page at the top and no dialog open,
  70 px down (`PULL_PEEK_PX` in `src/ui/backdrop.ts`) peeks; the next tap ends it, as Peek's does.
  The listeners are passive, so scrolling is never held. Untested on the phone yet: Chrome on iOS
  has its own pull-down menu (refresh, new tab, close), which a page may not be able to stop. An
  e2e drives touch events: a 40 px pull doesn't peek, 100 px does, a tap ends it; at the bottom a
  pull up does the same, and in the middle of the page neither does.

The whole run's findings are in [`../uat/2026-12-17-phone-run.md`](../uat/2026-12-17-phone-run.md).

**Checked locally:** types, lint, 312 unit (one new for ADR-0045), 130 e2e. New e2e: Start, 35
minutes on the clock, Done logs 35m, the button shows its tick and goes back; and the visits heading
on one line at 390 px, which fails without the CSS change; and a tap on a History row's category
or date cell opens the item.

**Not built, for discussion:** the core QuickStart's task path files a task under a category with
its own name. Ryan named his tasks and got two categories named the same as them. His view: the area
comes first, then the task, e.g. **farm**, then **Walk the puppy**. That's a new story (the
QuickStart asks what the task is part of, with examples), and it touches how a first category is
named, so it wants its own ADR.
