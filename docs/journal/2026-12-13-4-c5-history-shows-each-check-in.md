# 2026-12-13 (4): C5, history shows each check-in as what it is

Ryan, through the session coordinating today's work: C5 after D5. B2 is being built in parallel
(`b2-efforts`), so PROGRESS is left to that session.

**What was there:**
- History's Entries table showed only the note, or the item's name when there was no note. It
  didn't show links, and a check-in with neither showed just the item.
- The item page showed a link as "link ↗", and a bare check-in (C4) as the word "check-in".
- Check-ins on a step carried a step chip, but weren't grouped by step.
- A check-in always attached to the *current* step, even while a different step was looping (C2).

**Built:**
- `core/types.ts` and `core/reduce.ts`: a log entry now carries its `time-logged` event's `eventId`
  and `at`. They're derived from the event, so nothing new is stored and existing logs read as
  before.
- `core/checkin.ts` has `checkinShows(entry, visits)`, which returns one of four shapes:
  - link alone → `link`;
  - note alone → `note`;
  - both → `both`;
  - neither → `time`. That's the check-in's own time, or, when it closed a visit that began
    earlier (C3, ADR-0022), the range from that visit's start to the check-in.
- `core/checkin.test.ts` has 6 examples, including one from real events (Start, then a bare check-in
  25 minutes later, which reads as a range), and 2 fast-check properties:
  - the shape is exactly what the check-in carries;
  - a range always ends at the check-in, starts strictly before it, and starts at a visit that
    contains it.
- `ui/format.ts` has `checkinHtml`, shared by both pages. A link shows as the address without its
  scheme (`example.com/take-3 ↗`, truncated with an ellipsis, the full address in its title). A
  non-web link stays inert and struck through. Time is local clock time, e.g. `7:40 PM–8:05 PM`.
- `ui/history.ts`: the What column is now the item name, then the step chip if any, then what the
  check-in shows. Entries on the same day sort by time. `historyModel` takes each item's visits.
- `ui/app.ts`, the item page's "logged time & check-ins":
  - Check-ins on a step group under that step, in step order. The looping step is marked
    `⟲ looping`. Entries on no step follow.
  - Minutes and reps sit beside each entry.
- **A check-in made while a step loops attaches to the looping step**, not the current step, and the
  form says so ("attaches to step 2 · Chorus (looping)"). That's my reading of "check-ins on a looping
  step group under that step": the looping step is the one being practised. Ryan confirmed it (2026-12-13).
- **A contrast fix that axe found:** check-in links were `--cat-1`, which fails WCAG AA contrast in
  both themes. No axe test had ever rendered one. They're now body ink, underlined.
- `e2e/history-checkins.e2e.ts` seeds a show with two steps, a loop on the chorus, and four
  check-ins (link on the verse, note only, both, and a bare one after a Start). It checks the groups,
  the range, the link text and href, the looping attach, and History's table, plus axe on both
  pages, in light and dark. `e2e/checkin.e2e.ts` now expects a bare check-in's time, and the link by
  its address.

**Gates:** lint 0, `tsc` 0, 168 unit tests (8 new), 32 e2e (2 new: light and dark), casts, build.
This machine needed `playwright install chromium` after the fast-forward, because Playwright had
moved on.

**Checked in Chrome** (a preview build on :4180, seeded with the e2e's bundle), on the item page and in History:
- groups, links, notes, both, and the 12:00 PM–12:25 PM range all looked right;
- a bare check-in saved while the chorus looped went under the chorus, with its time alone;
- one fix came out of it: a long link's `↗` was swallowed by the ellipsis. Only the address
  truncates now.

The `⟲` in "⟲ looping" renders like a `0` in the UI font's small caps. That's pre-existing
(the steps panel has it too) and left alone.

**Ryan's call:** the Chrome check stands in for his local check, so C5 goes in as a PR with
auto-merge.

## Next
1. The B2 session adds PROGRESS lines for D5 (#72) and C5 once C5 merges.
2. If a check-in ever needs a step other than the looping one, let the form pick the step, defaulting
   to the looping step.
