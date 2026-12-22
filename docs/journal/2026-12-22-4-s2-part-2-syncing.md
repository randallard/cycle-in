# 2026-12-22 (4): S2 part 2, syncing through a private repo

Built to ADR-0058. A **Sharing** page at `#sharing` sets it up and shows it. Nothing links to it until
part 3, which adds Share on an item's page, names in History, and the quick starts.

## How it works

- **One sync** (`src/shell/sharesync.ts`): check that the repo is private, read the files that changed,
  then put this device's own file up if it differs. It compares git's own content ids, so nothing about
  what was sent has to be remembered.
- **`shared/<device>.json`** holds one fact a line. The device's id is in this browser only
  (`cycle-in.device`), so a device restored from a backup writes a file of its own.
- **When:** on opening cycle-in, on coming back to it, when a connection returns, three seconds after a
  change to a shared item, and with **Sync now**. A failed one says why on the page, and the change goes
  next time.
- **The repo and who you are** are in the log (`sharing-set`), so they come back with a backup. The key is
  kept as site keys are, on the device only.
- **It works in an empty repo,** so there's no README to remember to add.
- *Where your things are kept* now names the private repo.

## Found while building

- **A sync redraws the page, which would have wiped a half-typed note.** It now waits while a field is in
  use or holds something unsaved.
- **Setting sharing up again made you a new person,** which would have doubled your check-ins on the other
  side. The person's id is now kept from before.
- **The other person's check-ins counted toward your backup reminder.** They no longer do.

## Tests

`e2e/sharing.e2e.ts` runs two browsers against one stand-in for GitHub. It covers sharing, accepting,
doing it, and done for both; a repo that's public at the start, or made public later, getting nothing;
no connection; typing during a sync; and setting up again. Taking out the private check, and the
typing check, each failed a test.

**Not yet seen: real GitHub.** W18's write-access gap got past a stand-in like this one, so Ryan tries it
with a real private repo and two keys before this is committed.

## Ryan's first try on real GitHub

DuckDuckGo as himself, Chrome as the partner. Sending worked: the private repo was made empty, and the
offer reached it. Chrome said it had synced and offered nothing. It already had the items, so the item
offered was one it had, and only items you don't have were offered.

- **An item you already have is offered too:** *You already have it. Share it too.* It stays in your
  category and takes the other person's name and how often. A partner who starts from your backup needs
  this.
- **Two flaws behind it:** on an item you had, the other person's Dones applied before you said yes, and
  kept applying after you stopped sharing. Now they count only while you share it.

**Second try: it works on real GitHub.** Chrome shared it too and did it, and the Done reached DuckDuckGo.
Ryan: *"it's hard to see who did it and what time"*. Who and when is now on the Sharing page (*What others
did*, above what you share), on the item's page, in its category's *Done today*, and on the board as a line
when it comes in, since a done item just leaves the list there. Both keys were Ryan's, so a partner's own key
is still to be seen.
