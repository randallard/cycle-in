# ADR-0061: A list is handed over in a link
- Status: Superseded by [ADR-0063](0063-an-items-how-to-goes-with-it.md) in part: an item's how-to goes in the list too; the rest stands
- Date: 2026-12-22
- Deciders: Ryan (story S1: *"This should just be their own cycle-in with one category populated by my
  chore list - so after i hand it to them, it's up to them to maintain it - unless we do a shared repo"*,
  2026-12-22); drafted by Claude; accepted by Ryan 2026-12-22

## Context
Someone house sitting needs the house's chores. S2 can share them, but asks for a GitHub account, an
invitation and a key, which is a lot for a week. Sending a backup would hand over everything else too.
Ryan wants the sitter to have the list as their own, with nothing coming back, and an easy way to move to
S2's private repo if the two decide to.

## Decision
**A category's chores are handed over as a copy, inside a link.**

- **The list is in the link itself,** after the `#`, a part browsers don't send to the site. cycle-in stores
  it nowhere. It goes only where you send the message.
- **It holds each item's name and how often, and the category's name.** Not your notes, times, tags or when
  anything was last done.
- **Opened, it shows the list and asks first.** Then the items are added to their own cycle-in, in one
  category they can rename. They change it as they like, and you don't hear.
- **Each item keeps its id.** If you later share those items through a private repo (ADR-0058), theirs are
  recognised as the same ones, and they're asked to share them too. From then on it's S2, done for both.
- **Opening the link again adds only what's new,** so a corrected list can be sent again.

## Alternatives considered
- **Dones sent back by a second link:** you'd know what's been done, but it needs the sitter to remember, and
  Ryan chose nothing coming back short of a shared repo.
- **A private repo from the start:** what S2 is for, and one step away.
- **Dates on the link:** once it's their list, when to stop is theirs too.

## Consequences
- **Anyone with the link can read the list.** A chore's name can say that a house is empty, or where a key is.
  The screen that makes the link has to say so.
- A sent link can't be changed or taken back.
- Everything starts as not done, so a weekly chore you did yesterday shows as due.
- A long list makes a long link, and some apps cut those short. The screen says when it's too long to send.
