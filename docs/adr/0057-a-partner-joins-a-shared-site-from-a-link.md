# ADR-0057: A partner joins a shared site from a link
- Status: Accepted
- Date: 2026-12-20
- Deciders: Ryan (story W18: a link that opens Join a shared site, sent with the phone's Share, from
  menus, 2026-12-20); drafted by Claude; accepted by Ryan 2026-12-20

## Context
Story W18's partner has a cycle-in of their own, maybe new. Start your public site (O11) is about
making a site; the partner only needs to say which site, their name, and their key. cycle-in's pages
are told apart by the address's `#` part (`#item/…`, `#history`).

## Decision
- **The message's link is cycle-in's address with `?join=<owner>/<repo>`.** Opened, cycle-in takes the
  site from it, removes it from the address bar, and opens ***Join a shared site*** with that site
  filled in. The link holds only the site's public repo name: no key, nothing from anyone's log.
- **Join a shared site** has three steps: join the organization (GitHub's invitation email, making an
  account if needed), your name on posts, and your key. Saving writes a `site-set` (ADR-0054, ADR-0055):
  the first site's slot if there's none yet, otherwise a new one. No new event kind (ADR-0041).
- **Join a shared site is also in What next?,** where you paste the address, for when the link is
  lost.
- **The message goes out by the phone's Share,** or a Copy button where there's no share sheet.

## Alternatives considered
- **The site in the `#` part:** it would clash with cycle-in's own pages there.
- **Pasting the address only:** works, but it's one more thing to get right on a phone.
- **An email draft (`mailto:`):** ties it to email; Share reaches texts and chats too.

## Consequences
- Anyone with the link sees which repo it's for, as anyone can on the site itself.
- A link opened on a device whose cycle-in already has that site goes straight to the name and key
  steps, with nothing added twice.
