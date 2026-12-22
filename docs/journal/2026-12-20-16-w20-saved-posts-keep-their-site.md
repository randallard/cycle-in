# 2026-12-20 (16): W20, saved posts keep their site

The gap W20's journal (14) left: a post brought back started on the item's last site, not the one
picked. Now the site picked, as its repo's address, is kept with the post:

- **An unfinished post** (W13, this browser's `cycle-in.post-draft`) has `site`, read back only as a
  site's address.
- **A saved post** (W10, `post-saved` in the log) has `site` too, and a different site counts as a
  change worth saving (`samePost`).
- Brought back, either picks that site again if it's still one of yours (`slotOf`). Otherwise the
  form picks as before. Nothing is kept unless a site was picked.

Tests: the draft's round-trip property covers `site`, a bad address is dropped, the saved post
keeps it, and an e2e test picks the second site, reloads, saves for later, and opens it again.
