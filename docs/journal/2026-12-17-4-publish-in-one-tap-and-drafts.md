# 2026-12-17 (4): publish in one tap, and drafts

In UAT on his phone, Ryan wrote his first post with photos ("No leash at all today! Did great
around cows, calves, sheep, geese, and ducks", two photos of Oliver, Beatrice and the cows) and
reached the save step: one iOS dialog per file, then GitHub's upload page, find the folder, pick the
files, commit. *"how can we make publish easier than saving all the files individually then going
to GitHub and finding the folder and uploading each one..."*

Four options were put to him: one share sheet for all the files; an optional fine-grained key for
the site repo so cycle-in commits itself; signing in with GitHub (needs a server, against ADR-0043);
photos inside the post file (too big for a link). He chose the key with the share sheet as the
fallback: *"Combine 2 and 1 so the app falls back to 1 if no key"*. That reverses ADR-0035's "no
token", so it's [ADR-0046](../adr/0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md),
Proposed, and story W11.

The key stays out of the event log, so it is never in a backup, export or emailed file; each device
adds its own. It's checked on saving, and a refused key falls back to the no-key path for that post.

He also didn't want to publish yet: *"i want to create the post and publish it later or be able to
just save it for myself in cycle-in"*. That's story W10, Proposed: Save beside Publish, saved posts
on the item's page, "just for me" as a saved post never published. It needs its own ADR when it's
built (post text in the log, photos in the photos database).

Both are findings 14 and 15 in the day's UAT notes (on `phone-run-fixes`,
`docs/uat/2026-12-17-phone-run.md`). Docs only; no code yet.
