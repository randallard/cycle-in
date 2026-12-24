# 2026-12-24 (1): demo mode, and getting ready to let people in

Ryan wants to stream development and discussion on Twitch, publish to YouTube, and start a Discord
server. The plan is Epic G in the [stories](../stories.md). This is what had to come first, on
`ready-to-stream`.

- **J2's demo mode** ([ADR-0080](../adr/0080-whats-private-is-marked-in-the-log-and-covers-what-goes-with-it.md),
  [ADR-0081](../adr/0081-demo-mode-filters-the-log-before-anything-reads-it.md), both Accepted). The
  *Demo mode* page, from More and the footers, marks items and categories; Background… marks photos.
  Importing only what isn't private, J2's other half, isn't built.
- **Two things demo mode could have damaged.** Tidying up saved posts' photos works from the posts it
  can see, so hiding a post could have deleted its pictures. And an unfinished post in demo mode would
  have been saved over the real one. Clean-up reads the whole log, and demo mode's draft has a place of
  its own.
- **The property tests passed at first without running.** fast-check 5's `assert` is async and wasn't
  awaited; the lint gate caught it. Awaited, they pass, and breaking the filter four ways fails each time.
- **For contributors:** `CONTRIBUTING.md`, `SECURITY.md`, issue forms and a pull request template. The
  code of conduct waits for a contact address that isn't Ryan's own. It's first on the
  [go-live list](../GOING-LIVE.md), which has everything to do before the first stream.
- **Which machine a session ran on** is no longer said in PROGRESS or in three older journals
  (2026-12-13-30, 2026-12-22-13, 2026-12-22-40). This is a public repo, and it was nobody's business. Ryan asked for it, so it's an
  exception to the journal being append-only: only those words changed.
- **A design pass on it,** after Ryan tried it on his phone: a third button under each photo pushed the
  photos over each other. The test had used one photo; it now uses four and checks that nothing leaves
  its column. Private is a tick everywhere, not a button. The page says how much will show, has its switch
  at the top, and lists a private category once instead of everything in it. The bar is the app's blue
  and says how to turn it off. One name, *Demo mode*, in place of three.
- **More from Ryan's phone:** each photo in Background's list is cropped around its subject now, as it is
  behind the app; it was always the middle. The page behind the dialog no longer scrolls once the dialog
  reaches its end. *Subject…* and *Remove* fit side by side on an iPhone.
