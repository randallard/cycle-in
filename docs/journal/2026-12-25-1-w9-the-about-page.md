# 2026-12-25 (1): W9, a page that says what cycle-in is

Ryan picked W9 next: it's the link streams, Discord and an announcement will use. Built on
`w9-splash-page`; story [W9](../stories.md).

- **`public/about.html`**, a page of its own beside `backup-help.html`, with no scripts. The app's address is
  unchanged. The app's footers link to it as *About*.
- **Ryan's choices:** one main button, *Open cycle-in*, and the headline *"More of what matters, doing it
  all, one bit at a time"*.
- **The pictures are made up.** `pnpm about-pictures` builds the app, fills it with sample items and one of
  the CC0 example photos, and takes the board in light and dark, and the picture a chat app shows for a link.
  Run it again when the look changes.
- **A fork** changes the whole addresses in the page's `og:` tags; everything that opens the app is relative.
- **The footer link was "About cycle-in" at first,** which broke a test that finds the way home by a link
  named cycle-in. *About* is shorter anyway.
- **Seen once, not explained:** one unit test failed in one run, just after the full browser suite, and its
  name wasn't captured. Ten runs since have passed.

**Passed by Ryan** the same day. **Next:** once it's live, cycle-in-site's `DEFAULT_CREDIT_URL` points at it.
