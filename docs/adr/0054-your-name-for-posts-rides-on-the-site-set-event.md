# ADR-0054: Your name for posts rides on the `site-set` event
- Status: Accepted
- Date: 2026-12-20
- Deciders: Ryan (story W19: set it with your site's settings, write it only once it's set, from
  menus, 2026-12-20); drafted by Claude; accepted by Ryan 2026-12-20

## Context
Story W19: on a site two people share (W18), each post says who wrote it. cycle-in-site's ADR-0016
made that `format: 2`, format 1 plus an optional `author`, and asked cycle-in to write format 2 only
once you've given it your name. Ryan chose to set the name with the site's settings, which today
are only O11's *Paste your repo's address* step.

The name has to reach every device, so it goes in the log. ADR-0041 says the QuickStart writes only
events another screen already writes, and adds no new event kinds.

## Decision
- **`site-set` carries an optional `author`,** written from the same form as the address: *Your name
  on posts (optional)*, at most 80 characters, tidied of extra spaces.
- **Your name is the `author` on the `site-set` that set your site:** the last good one, as for the
  address. A `site-set` without a name takes it off. A bad address is skipped, name and all, and
  clearing the site clears the name.
- **A post is `format: 2` with `author` only when you have a name;** otherwise it's `format: 1`, as
  before.
- **A preview is rewritten when the name has changed** since it was written, here or on another
  device, keeping its folder and date, because a preview is exactly what will be committed.

## Alternatives considered
- **A new event kind, `author-set`:** the name would be independent of the site. But the QuickStart
  would write a kind no other screen does (ADR-0041), and with more than one site (W20) a name per
  site is what's wanted anyway.
- **A setting on this device only:** every device would need it typed again, and backups wouldn't
  have it.
- **The name in the publish preview, remembered:** Ryan's alternative, not chosen. The preview shows
  it in the file, but you change it with the site's settings.

## Consequences
- Older versions of cycle-in read the event's address and ignore its name, so a log stays readable
  everywhere.
- Changing the address without retyping the name takes the name off, because the form shows the name
  already kept and saves both together.
- W20 will make sites plural. Each site's `site-set` keeps its own name then, with no new event.
