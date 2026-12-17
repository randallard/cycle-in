# 2026-12-17 (5): ADR-0046 accepted; quick starts move with features

Ryan accepted [ADR-0046](../adr/0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md)
the same day it was proposed (#113): *"That's great - accept the adr"*. ADR-0035 and ADR-0042 are
now superseded by it in part (the no-token line, and recording a post published with a key); the
rest of each stands. W11 is Accepted.

He added a standing rule: *"make sure development always includes updates to the related quick
start"*. It's in `CLAUDE.md`. Stories now carry a "Quick starts:" line: W11 changes O11 (an optional
last step for the key) and O13 (which path this device takes); W10 changes O13 (Save for later).
ADR-0046 names the O11 and O13 changes in its decision. The earlier case that shows why: O11 still
said posts were "coming next" two days after W2 shipped (fixed in #112).

Open under the rule: cycle-in-site's `site-defaults-from-repo` changes what O11's "Name your site"
step should say; that wording lands in cycle-in when that branch merges.
