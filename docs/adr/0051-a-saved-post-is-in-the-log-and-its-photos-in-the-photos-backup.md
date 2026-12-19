# ADR-0051: A saved post is in the log, and its photos in the photos backup
- Status: Accepted
- Date: 2026-12-19
- Deciders: Ryan (*"i want to create the post and publish it later or be able to just save it for
  myself in cycle-in"*; that saved posts go in backups, 2026-12-19); drafted by Claude; accepted by Ryan 2026-12-19

## Context
Story W10 saves a post to publish later, or never. ADR-0050 keeps one unfinished post on one device
so it isn't lost; a saved post is kept on purpose, so it should be backed up and reach the other
device. There are two backup files: the data (the event log, weekly or so) and the photos (M4, when
they change). A post's photos are up to 1600 pixels, six to a post, so a few posts are megabytes.

## Decision
- **Saving writes an event, `post-saved`,** with the post's own id, what it's about (an item or a
  category), its title, tags, video and notes, and its photos' ids and descriptions. Saving it again
  writes another with the same id, and the latest is the post. So it's in every data backup.
- **Its photos stay out of the log,** in the post photos database (ADR-0050). They go in the photos
  backup file, in a list of their own, apart from the backgrounds and their limit of 35.
- **A device that has the post but not its photos says so,** and can't publish it until the photos
  are imported or taken off the post.
- **Publishing or deleting it ends it.** `post-published` gains the saved post's id; `post-deleted`
  takes it off every list. Both remove its photos from the device.
- **Saving needs no public site.** Only publishing does.

## Alternatives considered
- **Photos in the data backup too,** one file with everything: simplest to explain, but every weekly
  backup would carry every photo again, and soon be too big to email.
- **A database of posts, edited in place,** as photos are: a deleted post would be gone completely,
  but two devices' edits couldn't be merged the way events are, and the data backup would need a new
  format that older copies can't read.
- **Saved on one device only:** that's ADR-0050's unfinished post, which Ryan wants more than.

## Consequences
- **Deleting a post doesn't erase its words.** They stay in the log and in backups, like everything
  else in cycle-in, so Delete says so.
- Moving a post with photos to another device takes both backup files.
- Edited on two devices, the later save wins; the earlier one is still in the log.
- Older copies of cycle-in skip these events but keep them, and ignore the photos file's new list.
