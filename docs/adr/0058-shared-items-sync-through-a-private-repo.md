# ADR-0058: Shared items sync through a private repo
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan (story S2, "A private repo", from a menu, 2026-12-22); drafted by Claude; accepted by Ryan 2026-12-22

## Context
Story S2: two people, each with their own cycle-in, share some items without anything public. cycle-in
has no server of its own (ADR-0043). W18 already has both people in one GitHub organization
(ADR-0056), each with a fine-grained key (ADR-0046). The event log merges by event id and gives the
same result in any order.

## Decision
**Shared items travel through a private repo in the organization both people belong to.**

- **Each device writes only its own file** in the repo, holding the shared events it made, and reads
  everyone else's. Two devices never change the same file, so nothing needs merging on GitHub.
- **It syncs when cycle-in is opened, after a change to a shared item, and on a Sync button.** With no
  connection, changes wait on the device and go next time.
- **cycle-in checks that the repo is private** before every write, and refuses to send if it isn't.
- **The repo has its own key**, kept only on the device, as site keys are.

## Alternatives considered
- **Files sent to each other:** nothing is stored online, but each check-in needs a send and an import.
- **Live sync:** instant, but it needs a server (Epic H).
- **One file for everyone:** simpler to read, but two people checking in at once would collide.

## Consequences
- It isn't instant: you see the other's check-in the next time your cycle-in syncs.
- GitHub holds a copy of the shared items. *Where your things are kept* (O15) has to say so.
- **Everyone in the organization can read the repo**, because W18 gives members Write on all its repos.
  Setup has to say so.
- Git keeps history. Ending a share stops new events going, but doesn't erase what was sent. Deleting
  the repo does, apart from copies people already have.
