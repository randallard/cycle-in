# 2026-12-14 (8): W5 built in cycle-in-site, and what W6 would cost on Buttondown

## W5

Built in cycle-in-site, its PR #5 (auto-merge on), its journal 2026-12-14-1 and ADR-0013
(Proposed: share links are plain links, and the site's one script only adds to them). Every post
page has links for Facebook, X, Bluesky, Threads and Pinterest; a Mastodon server box; and an
Instagram panel with the photo and a caption to copy. Stories: W5 is Built.

## W6: the "before building" check

W6 said to confirm Buttondown's free tier, tag-filtered RSS automations and list export first.
From Buttondown's own pricing page and docs, read 2026-12-14:

- **Free covers 100 subscribers.** Paid tiers start above that.
- **Tags are a paid add-on, at $9 a month.** So is **RSS-to-email**, also $9 a month. W6's design
  (a tag per category, an RSS automation per category feed) needs both, so $18 a month from the
  first subscriber.
- **RSS-to-email's docs describe no tag filter** and don't say whether a newsletter can have more
  than one feed. So "one automation per category, sent to that tag" isn't confirmed even on the
  paid add-ons.
- **The subscribe form** can tag subscribers: one or more `tag` inputs on a plain HTML form
  posted to Buttondown's embed-subscribe endpoint. Subscribers can change "subscriber editable"
  tags themselves in Buttondown's Portal.
- **Export:** the docs page for it wasn't found, so it's unconfirmed.

Not built: whether to pay, drop per-category sending, or start with the story's "none" option
(a per-category "get it by email" link to a reader-side feed-to-email service) is Ryan's call.

Sources: https://buttondown.com/pricing, https://docs.buttondown.com/rss-to-email,
https://docs.buttondown.com/tags, https://docs.buttondown.com/portal,
https://docs.buttondown.com/building-your-subscriber-base
