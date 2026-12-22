# 2026-12-22 (5): S2 part 3, the screens

- **The quick start is the Sharing page.** *Share items with someone, privately* on What next? opens it.
  What's done is in the log, so going to GitHub and back can't lose the place, as W18's first try did.
- **Inviting:** with a key in place, the page walks letting members write, inviting them to the
  organization, a message to share or copy, and approving their key. It's folded away once someone else
  has been heard from.
- **Joining:** the message's link is `?share=<owner>/<repo>`. The repo is filled in and kept
  (`cycle-in.sharing-join`) until it's set up. The link opens nothing by itself: they still need to be in
  the organization and to have a key.
- **On an item's page:** Share or Stop sharing. The log and check-in forms say that the note and minutes
  go to the others too, as ADR-0059 asked.
- **In History:** *done by others*, apart from your own time and totals. It lists the latest ten, whatever
  period is showing.
- **On the board:** a Sharing link once it's set up, with a count when something is offered.

## Found while building

**A partner's key would have been thrown away.** It reaches nothing until the organization's owner approves
it, and GitHub shows a key only once. The page refused it, so they'd have had to make another. Now it's
kept, the page says what it waits for, and it works once approved.

**Still to see:** a real partner's key, and that *Open Pending requests* lands on the right page. That page
only opens for an organization's owner, so its address couldn't be checked from here.

## Ryan's check on the phone

Ryan, looking at an item in its category's list: *"I added with the QuickStart but how do i share it?"*.
Share was only on the item's own page. It's now in the item's ⋯ menu as well, and a shared item says so in
the list. Before sharing is set up, Share… leads to setting it up.
