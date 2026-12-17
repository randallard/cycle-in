# ADR-0046: Publish in one tap with an optional key scoped to the site repo; without one, one share sheet
- Status: Accepted
- Date: 2026-12-17
- Deciders: Ryan (UAT on his phone, 2026-12-17: *"how can we make publish easier than saving all
  the files individually then going to GitHub and finding the folder and uploading each one"*, then
  *"Combine 2 and 1 so the app falls back to 1 if no key"* and *"write the new adr"*); proposed by
  Claude; accepted the same day (*"That's great - accept the adr"*)
- Supersedes: [ADR-0035](0035-the-public-site-is-its-own-repo-from-a-template-written-with-no-token.md)'s
  "cycle-in holds no token for the site" only (the rest of ADR-0035 stands), and
  [ADR-0042](0042-a-post-is-recorded-when-you-say-its-committed.md) for posts published with a key
  (it stands for the link path)

## Context
ADR-0035 has cycle-in write posts through prefilled-file links and hold no credential. A text post
is one link and one Commit. A post with photos (W3) can't go through a link, so today it is: save
each file (iOS asks once per file), open GitHub's upload page, pick every file, and commit. Ryan did
this on his phone on 2026-12-17 with a two-photo post and stopped at the save dialogs. ADR-0035
named this cost and left a token to its own ADR "if the clicks become a chore". They have.

GitHub offers **fine-grained personal access tokens**: a key that can be limited to **one repository**
and to **Contents: read and write**, with an expiry, revocable at any time. GitHub's REST API accepts
calls from a browser page with such a key, so cycle-in can commit with no server of its own
(ADR-0043 holds).

## Decision
- **With a key: Publish commits the post and its photos in one tap.** cycle-in writes `index.md`
  and every photo to `posts/<dir>/` on the site repo's `main` in **one commit** (the Git Data API:
  blobs, a tree, a commit, then the branch moves), because the site's build needs post and photos
  together (W3). The preview of what goes public (W2) still comes first; nothing is sent until Ryan
  confirms it.
- **The post is recorded when GitHub confirms the commit**, with that commit, instead of on "I've
  committed it" (ADR-0042). If the commit fails, nothing is recorded and the preview stays, with the
  reason and the no-key path offered.
- **The key is optional, per device, and never leaves the device.**
  - It's set from the site's settings in cycle-in, with the steps to make one: Fine-grained token,
    **Only select repositories** → the site repo, **Contents: Read and write**, nothing else, and an
    expiry.
  - cycle-in checks it once on saving (it can read the site repo and nothing is asked beyond it) and
    shows which repo it reaches.
  - It lives in this browser's own storage (`localStorage`), **not in the event log**. So it is
    never in a backup, an export, an emailed file or a bundle imported on another device. Each
    device adds its own, and **Forget key** removes it.
- **Without a key: one share sheet instead of a save per file.** Publish offers **Share the files**,
  which opens the phone's share sheet with all of them at once (`navigator.share` with files), so
  **Save to Files** puts them in one place; then GitHub's upload page for the post's folder, as now.
  Where a browser can't share files, it falls back to today's one save per file. A post without
  photos keeps W2's one link.
- **The quick starts change with it.** O11 (start your public site) gains an optional last step,
  *Publish from cycle-in in one tap*, with the key's steps; O13 (publish your first post) says
  which path this device will take.
- Publish says which path it will take before it starts: *"Publishes to RKhetlyr-Quests"* with a key,
  *"You'll add these on GitHub"* without one.

## Alternatives considered
- **Keep no key, share sheet only.** Removes the per-file saves but keeps the trip to GitHub, the
  folder and the picker: the part of the process Ryan named.
- **Sign in with GitHub (OAuth or a GitHub App).** No key to paste, but exchanging the sign-in for a
  token needs a server of our own (GitHub's token endpoint doesn't answer browser pages), which
  ADR-0043 rules out.
- **A classic token, or one for all repos.** Simpler to make, but it could change every repo Ryan
  has. A fine-grained one for the site repo alone limits the harm to posts.
- **Photos inside the post file.** Too large for a link; it only moves the problem.
- **Sync the key with the event log, set once.** Convenient, but every backup would then carry a key
  that can write to the repo, and backups are emailed (K1).

## Consequences
- With a key, a post with photos is: Publish → check the preview → Publish. On any device with the
  key.
- **cycle-in holds its first credential.** Anything that can run script in cycle-in's page could
  read it and write to the site repo, until it expires or is revoked. That's bounded: one repo,
  file contents only, no settings, no other repos, and the site's history keeps every change.
  Content Security Policy, already strict on a static site, matters more from here.
- The key expires (GitHub's maximum, or Ryan's choice); cycle-in says so when GitHub refuses it and
  falls back to the no-key path for that post.
- Forks: a fork's owner makes their own key for their own site repo. Nothing changes for anyone who
  doesn't add one.
- Drafts (W10) are separate: where a post lives before it's published doesn't change how it's
  published.
