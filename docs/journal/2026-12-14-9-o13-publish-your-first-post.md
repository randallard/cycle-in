# 2026-12-14 (9): O13 built, publish your first post

Ryan asked which quick starts could be built now. O12 and O9's "Research it first" wait on R1, O4
needs a decision about sending answers to a model, and O5 is parked. So he chose a new one:
"Publish your post quick start". It's story O13.

## What it does
- **On What next? only once the site is started.** `QuickStartInfo` gains `after`: an entry is
  offered once that quick start is done. O13 has `after: "site"`, so it appears once W1's address is
  in the log, on any device.
- **Done from the log:** a `post-published` event (W2), so publishing from an item's own Publish…
  ticks it as well.
- **One screen** (`POST_STEPS = ["pick"]`): what a post is, the site's address, that nothing is
  public until committed, where Publish… lives for next time, then the items to choose from.
  `postCandidates` (pure) gives the items in rotation, the most recently checked in first, then by
  name, at most 8.
- **Choosing an item** closes the quick start, opens W2's publish form for it and moves to its page.
  The hashchange handler used to close every form on a route change. It now keeps a publish form
  whose item is the page being opened; any other route change still closes it.

No new events, no new publishing code, no ADR: it only leads to W2.

## Checks
- Core properties: the card offers exactly the built quick starts whose `after` is done; O13 is
  offered only with a site and ticked by a post; `postCandidates` keeps only live items, at most
  `max`, newest check-in first then by name, and leaves out nothing that ranks higher.
- e2e (`e2e/publish.e2e.ts`): not offered without a site; with one it's last on the card, passes axe,
  Close keeps it; choosing Cello opens the publish form on its page, and committing ticks it.
  Putting back the old hashchange handler (close every form) fails it.
- 311 unit, 118 e2e. Screenshots on a phone, light and dark; the choices are a row of buttons, not a
  bulleted list.

## Next
Ryan's own first real post (O13 walks it), the Bridgy Fed check, then R1's discussion.
