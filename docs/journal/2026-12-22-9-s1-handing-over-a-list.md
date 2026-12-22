# 2026-12-22 (9): S1, handing over a list

Built to ADR-0061.

- **Handing over:** *Hand over this list…* on a category's page names what goes, warns that anyone with the
  link can read it, and makes a message to share or copy. Nothing needs setting up first. Items put away, and
  one-offs already done, are left out.
- **The link** is `#list=` and the list, encoded. `src/core/handover.ts` checks all of it when it's opened,
  since anyone can write one. Cut short, it's refused as a whole and says so.
- **Opening it** comes before the welcome, for someone who has never seen cycle-in. It shows the list, and
  adds it only on a yes. Items they already have stay as they are.
- **Moving to a shared repo:** S2 and S3 as they are, with one addition. S3 asked about each item someone
  already had, so a list of ten was ten taps. Several from one category are now one card, which says that
  they take the other person's names and how often. It's still a separate yes from new items, as ADR-0060
  has it.

## Known limits

- **It opens in the browser the message app uses.** If they keep cycle-in in another browser, or on their
  home screen, the list is added to a separate copy.
- A message over 6,000 characters is refused, since some apps cut long links. That's several dozen items.

## Tests

Any list arrives as it was sent, cut anywhere it's refused, and none of it is in the part of the address the
site is asked for. Two browsers hand over, send again with one more, then move to a shared repo in one tap.

## Trying it with a real list

Ryan: *"I'm not sure i know the way to set up a good list for this - can you give it a try and there might be
some rough edges to smooth out"*. His list: the dog fed at about 8:15 am and 9 pm, the cats' dish filled after
each, the cats' water once a day, the plants on Saturday or Sunday. Claude set it up through the screens,
handed it over, and opened it at three times of the week. Fixed here:

- **The chores were under a backup to choose and six quick starts.** For someone new, a handed-over list now
  shows its chores first. The quick starts stay under What next?, and a backup is asked about another day.
- **Timed items were in no order:** the evening's above the morning's. ADR-0003 says soonest first, but the
  code shuffled them. They're now in order of time, those that went by too.
- **The category was typed again for every item.** Add item now offers the one last added to, or the one whose
  page you're on.

*Saturday or Sunday* isn't possible yet: weekly shows from Monday, and done on Tuesday it's gone by Saturday.
Ryan wants days on a weekly item, both any one of them and every one, which is its own story. *After the dog*
stays as a time five minutes later, his choice.
