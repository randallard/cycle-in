# ADR-0049: A post can be about a category, when its time was logged on one
- Status: Accepted
- Date: 2026-12-19
- Deciders: Ryan (*"anytime I just log time I'd like to be able to create a post from that"*);
  drafted by Claude; accepted by Ryan
  2026-12-19

## Context
`post-published` (ADR-0042) names the item its post is about, and cycle-in-site requires an `item` on
every post, whose page gathers that item's posts. But a panel's **Log time…** logs time on a category
with no item, so there was nothing to name.

## Decision
- **`post-published` has an `itemId` or a `category`.** A post made from time with no item has the
  category. One with neither is skipped when the log is read.
- **On the site, the category stands in for the item:** `item` is the category's slug and
  `item_name` its name. The site needs no change.
- cycle-in lists these posts on the category's focus page, and on those above it.

## Alternatives considered
- **Make an item first:** a step in the way, and an item in rotation that nobody asked for.
- **An empty `itemId`:** no change to the event, but every such post would look like the same item.
- **Let the site take posts with no item:** existing copies of the template wouldn't get the change.

## Consequences
- An older copy of cycle-in skips such a post when it reads the log, but keeps the event.
- An item with the same name as its category (Cello in Cello) shares one page on the site.
