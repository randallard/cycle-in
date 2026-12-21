# ADR-0055: More than one site, each in a slot of the `site-set` event
- Status: Accepted
- Date: 2026-12-20
- Deciders: Ryan (story W20: add one by running Start your public site again, pick it in the publish
  form, call it by its repo's name, from menus, 2026-12-20); drafted by Claude; accepted by Ryan 2026-12-20

## Context
Story W20: someone with their own site and one shared with a partner (W18) publishes to either from
one cycle-in. Today the log holds one site: the last good `site-set` wins, and one with no address
clears it (ADR-0035). Since ADR-0054, the same event carries your name for posts.

Old logs must read as they always have, and a log written here must not break an older cycle-in on
another device.

## Decision
- **`site-set` gains an optional `slot`,** a short id for one site. An event without one is the
  first site's, so every log written so far is one site, read exactly as now.
- **For each slot, the last good `site-set` wins,** and one with no address removes that site. Its
  `author` (ADR-0054) belongs to that site. Your sites are listed in the order they were first added.
- **Start your public site, run again,** asks whether to change a site you have or add another. Adding
  writes a `site-set` with a new slot.
- **A site is called by its repo's name.** Nothing to type.
- **`post-published` records the site** it went to, as its repo's address. A post recorded before
  this went to the first site.
- **The publish form** shows a choice of site only when there's more than one. It starts on the site
  that item's last post went to, otherwise the first.
- **This device's keys** are kept one per site, each with the repo it was made for (W11 already
  stores the repo with the key).

## Alternatives considered
- **A new `site-added` event kind, with `site-set` kept for the first site:** two events for one
  fact, and the QuickStart would write a kind no other screen writes (ADR-0041).
- **Every `site-set` adds a site:** every log that ever changed its address would suddenly have two
  sites.
- **A site per category:** nothing to pick when posting, but Ryan chose a choice in the form.

## Consequences
- An older cycle-in reading a log with two sites sees only the last `site-set`'s site, as if it had
  replaced the first. That's wrong only until that device updates, and nothing is lost: the events
  stay in the log.
- Every place that reads the one site (about 14 in the app) reads a list, or the site a post went to.
- W18's *Share your site* adds its shared site the same way.
