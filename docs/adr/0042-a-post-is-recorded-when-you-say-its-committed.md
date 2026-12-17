# ADR-0042: A post is recorded when you say it's committed
- Status: Superseded by [ADR-0046](0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md) in part: for posts published with a key, GitHub's confirmed commit records the post; the rest stands
- Date: 2026-12-14
- Deciders: Ryan (story W2, handed to this session 2026-12-14; accepted 2026-12-14); drafted by Claude

## Context
Story W2 ([stories](../stories.md)) publishes an item, or one of its check-ins, as a post on the
person's public site. ADR-0035 decided how a post gets there: GitHub's new-file page opens already
holding the post's file, and the person presses Commit; cycle-in holds no token. W2 also asks that
cycle-in "records that it was published (an event with the post's path), so the item shows
published and links to the post".

Without a token, cycle-in can't see whether the commit happened. Opening the link isn't committing:
the person may close the tab, edit the text, or commit later.

## Decision
- **A new event, `post-published { itemId, dir, title, item, entryId? }`.** `dir` is the post's
  folder under `posts/` (`YYYY-MM-DD-slug`), `item` the item's slug on the site, `entryId` the
  check-in it was made from. The reducer keeps well-formed ones in `State.posts`, each folder once.
- **It's written when the person presses "I've committed it",** after the preview and the link.
  Previewing, opening GitHub and Cancel write nothing.
- **The post is built to cycle-in-site's own rules** (its ADR-0012): `format: 1`, title, date with
  its offset, item, item name, category, and tags and video when given. Every header value is
  written as a JSON-quoted string, which YAML reads as the same text, so nothing in a title or tag
  can be taken as YAML. The folder is the local date and the title's slug, with `-2`, `-3`… when a
  recorded post already has it.
- **An item keeps its first slug,** so renaming it doesn't split its page on the site.
- **A post too long for a link** (over about 7,000 characters of link) opens GitHub's editor empty
  on the right file, and cycle-in offers to copy the text to paste.

## Alternatives considered
- **Record on opening the link:** one press fewer, but it records posts that were never committed.
- **Check the site for the post** (fetch its page or feed): would confirm it, but it's a network
  read of the person's site from cycle-in, and the build takes a minute or two; a later story can
  add a "check it's live" step.
- **A token to commit directly:** ADR-0035 already turned this down.

## Consequences
- A post recorded but never committed shows on the item as published, with a link that 404s. The
  person can see it; removing a recorded post is for a later story.
- Images are W3; this post format has none yet.
- The folder number (`-2`) only knows posts recorded in this cycle-in, not ones added on GitHub by
  hand; GitHub's editor refuses a file that already exists, so a clash is visible, not silent.
