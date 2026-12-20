# 2026-12-19 (5): W11, what protects the key

ADR-0046 says a content security policy is "already strict". There isn't one, so W11 starts with it:
ADR-0052, Proposed. It was tried on a throwaway build before writing it down. One e2e helper
(`pixelAt` in `background.e2e.ts`) loads a `data:` image and needs to use a blob instead.

Looking at what else could read a key turned up something the policy can't fix. Storage is per address,
and all of an account's project sites are at `<account>.github.io`. Ryan's account has 31 with Pages on.
Of their front pages, four load scripts from other companies, and the root page (`randallard.github.io`)
loads Vue with no fixed version. Those could already read cycle-in's log; with W11 they could read a key
that writes to the public site.

**Options for Ryan:**
1. An address of its own: a free GitHub organization (`<name>.github.io`) or a custom domain. Protects the
   log too. Each device moves over once, with its backup files.
2. Stay, and take the outside scripts off the other sites, or turn those sites off. Holds only as long as
   nothing like them is added.
3. Accept it: the key reaches one repo, its history keeps every change, and it expires.

**Next:** Ryan reads ADR-0052 and chooses.

## Later the same day

Ryan accepted ADR-0052 and chose option 1, an address of its own.

- **The policy is built** (`csp.ts`, added to the page by `vite.config.ts` on build only). All 267 e2e
  pass under it, with a new test that tries to run inline and outside scripts. It's checked in Chromium
  only: the dev-server preview has no policy, and Playwright's WebKit doesn't run on this machine, so an
  iPhone first meets it on the live site.
- **The move is ADR-0053, Proposed** (story W15). What shaped it: only a page at the old address can read
  what devices hold there. After a transfer the old project site goes, but `randallard.github.io`'s own
  repo should be able to serve a `cycle-in/` folder at the same path. Not tested yet; it has to be, with
  a harmless page, before the transfer.

**Does it work for others?** (Ryan asked.) Checked cycle-in, cycle-in-site, branching-video, research-kit
and research-flexibility. Nothing relies on sharing storage with cycle-in; they meet through links, files
and public addresses. People using the public copy are covered. **Forks weren't:** SETUP has people fork to
their own account, where our own quick starts also put their public site, so they'd have had the same
problem. ADR-0053 now has forks go in an organization, and a check before a key is saved.

Two story ideas from Ryan the same day, recorded and not queued: J1, a private place to ponder behind a
PIN, and J2, marking things private for a demo mode and for imports.

**Paused here.** PROGRESS has the pick-up list.

## Before the commit

Ryan said to commit it and open its PR. Run again first: 348 unit and 267 e2e pass. Playwright's new
version needed its browser downloaded (`pnpm exec playwright install chromium --only-shell`).

For running the e2e projects side by side: Vite allows one preview server per folder, so start one and
give every run its `E2E_PORT`. Check the port is free first. Playwright reuses whatever answers there, and
an old preview from another checkout on 4321 failed a run that had nothing wrong with it.

## ADR-0053 accepted

#134 merged and is live with the policy. Ryan accepted ADR-0053, and would rather name the organization
with their initials and `cycle-in`, *"so others can do the same"*. The ADR now suggests that pattern, and has
every device backed up before the transfer.

Ryan asked whether WebKit had been tested. Their iPhone has tried features, such as the post form under its
row (finding 34), but that was before the policy. The policy itself hasn't been seen in WebKit.

**Next:** the iPhone check, then the test page at the old address, once Ryan says it can be pushed.
