# ADR-0053: cycle-in moves to an address of its own
- Status: Accepted
- Date: 2026-12-19
- Deciders: Ryan (chose an address of its own over cleaning up the other sites or accepting the risk,
  2026-12-19); drafted by Claude; accepted by Ryan 2026-12-19

## Context
A browser keeps a site's storage per address, and all of a GitHub account's project sites share one:
cycle-in is at `randallard.github.io` with 30 others, some loading scripts from other companies. Any of
those scripts, run in the same browser, can read cycle-in's log, and could read the key W11 adds
([ADR-0052](0052-the-page-carries-a-content-security-policy.md)).

A new address starts empty. What's on each device stays in the old address's storage, and only a page
there can read it, so the old address can't just go away.

## Decision
- **A free GitHub organization holds only cycle-in.** `github.io` addresses count as separate sites, so
  nothing else shares its storage. The name `cycle-in` is taken. The suggested pattern is the owner's
  initials and `cycle-in`, such as `ab-cycle-in` for `https://ab-cycle-in.github.io/cycle-in/`, so anyone
  who forks can name theirs the same way. Any free name works; Ryan picks theirs when making it.
- **The repo is transferred there,** keeping its name, history, issues and pull requests. GitHub
  redirects the old repo links and git address. No other site is ever published from the organization.
- **The old address keeps a working copy, marked as moved.** `randallard.github.io`'s own repo gets a
  `cycle-in/` folder with the last build, a notice on top linking to the new address, and its two
  backups. It's there to move devices, and is never updated after.
  Serving a folder at a path a project site used to have is tested with a harmless page first; if it
  doesn't work, this record is changed before anything moves.
- **Every device is backed up before the transfer,** data and photos, in case the old address shows nothing
  for a while.
- **Each device moves once, with its two backup files:** back up the data and the photos at the old
  address, import both at the new one.
- **No key is saved before this is done,** and cycle-in never offers to save one at the old address.
- **A fork gets the same protection the same way.** SETUP's fork steps start with a free organization for
  cycle-in alone, chosen as the fork's owner. Forking to a personal account still works for everything but
  the key.
- **cycle-in checks before it saves a key:** if it's running at the same address as the person's public site
  (`you.github.io` for both), it says why that isn't safe, links to the steps, and doesn't save it.

## Alternatives considered
- **A custom domain:** also its own address, and could move to another host later, but it costs money
  each year, and losing it would lose the address. The organization can have one added later.
- **The new address passes the data over by itself** (one page messaging the other): fewer steps per
  device, but it's code that accepts a whole log from another site, for a few devices, once.
- **Leave the repo, and publish its build from a second one:** nothing to transfer, but two repos to keep
  in step from then on.

## Consequences
- Not in the backups, so chosen again on each device: the backup plan, the background style, and the
  quick starts ticked on that device. An unfinished post should be saved or published first.
- Home screen icons and bookmarks point at the old address until they're made again.
- After moving, a device's old copy stays in the old address's storage, where the other sites can still
  read it, until that site's data is cleared in the browser. The notice says how.
- Branching Studio and cycle-in no longer share storage, so a loop can't be handed over that way (an open
  idea in the stories). A link still works.
- **For someone using the public copy:** nothing to set up. Their site, research sites and player are on
  their own account's address, so none of them can read cycle-in. Their key would be held by a page this
  project publishes, so they're trusting what's deployed here; a fork avoids that.
- **For someone who forks:** the usual fork goes on their own account, beside the public site, research
  sites and player the same quick starts and guides have them make. That's the problem this fixes for Ryan,
  so the organization step matters to them as much.
- The check sees only the public site's address. It can't see an account's other sites, so SETUP says it.
- **The other repos stay where they are.** cycle-in-site, branching-video and research-kit are reached by
  links, files or public addresses, not shared storage. To edit: the address in this repo's README and
  SETUP, the credit link in cycle-in-site, and the walkthrough in research-kit. Copies of cycle-in-site
  already made keep the old repo link, which redirects as long as no new `cycle-in` repo is made on the old
  account.
- Renovate has to be turned on for the organization, and the repo's settings checked after the transfer.
