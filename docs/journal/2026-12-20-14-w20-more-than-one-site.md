# 2026-12-20 (14): W20, more than one site

Ryan's choices from menus: add one by running **Start your public site again**, pick it with a
**choice in the publish form**, and call each by **its repo's name**. The log's shape is
[ADR-0055](../adr/0055-more-than-one-site-each-in-a-slot-of-the-site-set-event.md), accepted by Ryan.

- **The log:** `site-set` has an optional `slot`. Without one, it's the first site, so every older
  log is one site, read as before. A property test checks this against the old rule. `sitesFrom`
  keeps the last good event per slot, removes a slot on an event with no address, and keeps the
  order sites were first added. `post-published` records the site's address. `siteOfPost` finds a
  post's site, falling back to the first.
- **`state.sites`**, with `state.site` and `state.postAuthor` kept as the first's, for the screens
  that have only one (O13, What next's tick).
- **O11 again,** with a site: *Your public site* offers **Change <repo>** for each, or **Add another
  site** (a new slot, starting from the top). An address that's already one of your sites is
  refused.
- **Publishing:** a **Site** choice only with two or more. It starts on the site that item's last
  post went to, else the first. The preview, the key, the name and *I've committed it* all use the
  post's site.
- **Lists and details:** each post's link and Details go to its own site, and with two or more
  sites a row says *on <repo>*.
- **Keys:** one per site on this device (`withKey`). A single key stored before this reads as a list
  of one. Forget takes off only that site's key.
- **Bug found by the new e2e test, fixed before commit:** the preview still built GitHub's link from
  the first site. The post was signed for the second site but would have gone to the first.

**Not yet:** a saved post (W10) doesn't remember its picked site. Brought back, it starts on the
item's last site again. **Next:** W18's *Share your site* quick start, which adds a shared site this
way.
