# ADR-0052: The page carries a content security policy
- Status: Accepted
- Date: 2026-12-19
- Deciders: Ryan; drafted by Claude; accepted by Ryan 2026-12-19

## Context
[ADR-0046](0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md) lets a device hold
a key that can write to the site's repo, and counts on a content security policy being "already strict".
There is none: not in the page, and GitHub Pages sends no such header and can't be told to. Today only
cycle-in's own escaping (`esc`) stands between text in the log, or in an imported file, and a script.

## Decision
- **The built pages carry a policy in a `<meta>` tag,** first in the head, before any key can be saved:

  ```
  default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline';
  img-src 'self' blob: https:; connect-src 'self' https:; base-uri 'none'; form-action 'none'
  ```
- **Only cycle-in's own script files run.** Nothing inline, and nothing from another address, so markup
  that slips past the escaping can't run anything.
- **Photos may come from any `https:` address,** shown or fetched, because a background can be a pasted
  link (M1) or a search result (M3), from any site.
- **Inline styles stay allowed:** the category colours and bar widths are `style` attributes.
- **The help page gets one too,** with no scripts at all. The dev server has none, since Vite's own
  reloading needs inline code; the e2e suite runs against the build, so it runs under the policy.

Tried on a throwaway build, 2026-12-19: no violations on opening, injected inline scripts didn't run,
and the desktop e2e suite passed but for one test whose own helper loads a `data:` image.

## Alternatives considered
- **Only GitHub and Openverse in `connect-src`:** stricter, but photos from links and search couldn't be
  kept, only shown from their link. Images from anywhere would still be a way to send something out.
- **Trusted Types:** would check every place HTML is written, but Safari only has it from version 26,
  and the rule above already stops what they'd write from running.
- **A host that sends headers:** adds what a `<meta>` policy can't do (refusing to be framed), but means
  leaving GitHub Pages.

## Consequences
- A new kind of outside content (an embedded player, say) needs a change here first.
- If a script did run in cycle-in, this wouldn't stop it sending data to an `https:` address.
- **It doesn't protect the key from other sites at the same address.** A browser keeps storage per
  address, and every project site of one GitHub account shares `<account>.github.io`. So a script on any
  of them, opened in the same browser, can read cycle-in's log, and could read the key. On Ryan's
  account that's 31 sites, some loading scripts from other companies. ADR-0046 didn't weigh this. It
  needs its own decision before W11 saves a key.
