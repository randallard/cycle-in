# ADR-0070: The Entries gear turns on Fix entries, which edits or removes any entry from History
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan (design pass on History, 2026-12-22: chose "Edit… on each row" for fixing an entry
  from History, then, shown that ADR-0047 keeps the rows clean, chose "Gear turns on Fix entries");
  proposed by Claude; accepted by Ryan 2026-12-23
- Supersedes: [ADR-0047](0047-a-done-can-be-removed-from-history-after-the-fact.md)'s first two
  decisions only (what the gear offers, and where Remove… and its confirm sit); the rest of
  ADR-0047 stands

## Context
Walking History as someone new (design pass, 2026-12-22), nothing on the page says an entry can be
fixed. A logged time is fixed by guessing that its name opens the item's page and finding Edit in
that page's log. A Done is removed another way, in another place: ⚙ → Remove a Done… → Remove… →
Remove. Two ways to take something back, one of them behind a menu named for neither.
ADR-0047 put Remove behind the gear so the rows stay clean (Ryan: *"I don't know about a remove
button at all times"*); that still holds.

## Decision
- **The gear's Remove a Done… becomes Fix entries….** Choosing it shows **Edit…** on every time row
  and every Done row, with a line saying *Choose Edit… on the entry to fix* and **Finished**. The
  rows are clean otherwise, as ADR-0047 has them. It works on any of Everything, Time only and Item
  changes, so choosing it no longer switches the list.
- **Edit… opens one box under its row,** the same box an item's own log uses: **Minutes** and
  **Day**, with **Save** and **Cancel**, and the removing action set apart below them so it isn't
  beside Save. On a time row that's **Remove entry** (ADR-0029: struck through, with Put back). On
  a Done row the box has Minutes when the Done logged time, no Day (a Done's day isn't changed),
  and **Remove this Done…**, which asks inside the box: *Remove this Done and its 1h00?*
  **Remove** / **Keep**. What Remove takes back is ADR-0047's, unchanged.

## Alternatives considered
- **Edit… on every row, always** (Ryan's first pick). The most findable, but it brings back the
  buttons under every thumb that ADR-0047 removed.
- **History read-only, with a Fix… link to the item's page.** One place to fix things, but a Done
  would have to move there too, and the item's page doesn't list item changes.
- **Leave the two flows and tidy them.** Least change; the two flows stay.

## Consequences
- One way to fix anything in History, and it's the item page's way, so learning one teaches the
  other.
- e2e tests that choose Remove a Done… choose Fix entries… and Edit… instead.
- The gear still holds Create a post…; its menu is still the place for less common actions.
