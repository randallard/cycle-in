# ADR-0035: The public site is its own repo from a template, written to with no token
- Status: Superseded by [ADR-0046](0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md) in part: "cycle-in holds no token for the site"; the rest stands
- Date: 2026-12-13 (accepted the same day: Ryan, *"Yea"*)
- Deciders: Ryan (Epic W, 2026-12-13: *"one public site"*, and *"anybody that forks a project for
  their own cycle in has the means to start their own public site"*); proposed by Claude, for Ryan
  to accept or change

## Context
Epic W gives Ryan one public site of chosen posts, on GitHub Pages, that people follow by feed,
Bridgy Fed, share links and email. Any fork of cycle-in must be able to start its own.

Three constraints shape where it lives:
- **A fork must start clean** (story D5). The cycle-in repo is what people fork, so Ryan's posts
  can't be in it.
- **cycle-in holds no credential.** R2 chose prefilled-file links over a GitHub token for effort
  repos, and reconsiders a token only with its own ADR.
- **Where each person's site lives is their own data,** not something the code can know.

## Decision
- **The public site is a separate repo, created from a template repo, `cycle-in-site`.** The
  template carries:
  - the site build (GitHub Actions to Pages);
  - a config file holding the site's title, its author, and its email setting (Buttondown, the
    home service, or none);
  - an empty `posts/` folder.
- **"Start your public site" in cycle-in** opens GitHub's "Use this template" page for it, and shows
  the one-time step of turning on Pages (Source: GitHub Actions).
- **cycle-in writes posts with prefilled-file links:** GitHub's editor opens already holding the
  post's file, and the person presses Commit. Images go through GitHub's upload page (W3). cycle-in
  holds no token for the site.
- **The site's address is a fact in the person's own event log** (a new event kind, `site-set`,
  with the repo's address). It is never a constant in the code, so a fork has no site until its
  owner starts one.

## Consequences
- A fork of cycle-in carries no posts and no site address. Its owner starts their own site from the
  same template, and the cycle-in fork can stay up to date without merging anyone's posts.
- The site and cycle-in change separately: posts are commits to the site repo, and changes to the
  site build go to the template, which existing sites can copy in when they choose.
- Publishing takes one Commit press per post (plus an upload for images). That is the price of
  holding no credential, as in R2.
- Because the address is synced like any other event, it's set once and reaches every device.

## Alternatives considered
- **Posts in the cycle-in repo** (a `site/` folder on the same Pages deploy): one repo, but every
  fork would copy Ryan's posts, and his posts would sit in the history of the code people fork.
- **A GitHub token in cycle-in** to commit posts without the editor: one click fewer, but it's the
  first credential cycle-in would hold, and the stored token could change every repo it reaches.
  R2 left that for its own ADR, if the clicks become a chore.
- **WordPress or another hosted blog engine:** email and comments out of the box, but a server to
  run or pay for, and a stored password for cycle-in to post with.
- **The site's address in config or the build** (an environment variable): simpler, but it's per
  person, so every fork would have to edit code, and it wouldn't sync across devices.
