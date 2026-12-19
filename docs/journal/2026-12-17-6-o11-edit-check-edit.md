# 2026-12-17 (6): O11, edit site.yaml, check the site, edit again

Reviewing cycle-in-site's `site-defaults-from-repo` (title and description from the repo's name and
About text), Ryan asked for the quick start to go with it: *"make sure the flow allows going back
and forth - describes editing the site yaml then checking it then editing again if they want"*.
This is the first change under his rule that features and their quick starts move together
(journal 2026-12-17-5). Branch `o11-edit-check-edit`, worktree `../cycle-in-wt-o11`.

- **Name your site** says what site.yaml holds, that anything it leaves out comes from the repo (its
  name as the title, its About text as the description), and how to edit a line: take the `#` off
  the front if there is one, change the text after the colon, Commit. Each commit rebuilds. A hint
  says the next step shows the site, and ← Back returns here to edit again.
- **Your site is on its way** gains *Check it, change it*: look it over, and **Edit site.yaml
  again** links straight to GitHub's editor. Its last hint says the quick start stays on What next?
  with Again.

The "take the `#` off" wording covers both kinds of copy: new ones have the three lines commented
out; older ones (Ryan's) have them set.

**Checked locally:** types, lint, 311 unit, 118 e2e. The O11 e2e now checks Edit site.yaml again,
Back to Name your site with the new wording, and forward again. (An old preview server from 12-12
was still on port 4321 and served stale code to the first run; a free port gave the real result.)

**Merges with** cycle-in-site's `site-defaults-from-repo`; finding 10 in the UAT notes.
