# 2026-12-14 (5): W1 and O11, start your public site

Stories [W1 and O11](../stories.md), on `o11-public-site` (from `o8-what-next`, while #94 waits to
merge). Ryan asked for O11, which needs W1. 7561 had W1 next on its list; I asked before starting
and had no reply by the time it was built, so it's flagged to 7561 now.

**W1 (ADR-0035, no new ADR).** A new event, `site-set { repo? }`, holds the site repo's GitHub
address; the last one wins and one with no repo clears it. The reducer gives `State.site`
(`{ owner, repo }`). `src/core/site.ts` reads a pasted address, the repo's
(`https://github.com/me/site`, with or without `.git`) or its Pages one (`https://me.github.io/site/`),
and refuses anything else (not https, not GitHub, bad names). It also makes the links: the
template's "Use this template" page, GitHub's editor on `site.yaml`, and the Pages address. A custom
domain (site.yaml's `url`) isn't known to cycle-in yet.

**O11.** **Start your public site** on the What next? card opens six steps in the QuickStart's frame:
1. **Start your public site:** what it is; best on a computer; needs a free GitHub account (with a
   link to make one); cycle-in never holds a password or key.
2. **Make your site's repo:** **Open the template on GitHub** (a new tab), name it, keep it public.
3. **Turn on Pages:** Source: GitHub Actions, and the `DEPLOY_PAGES` variable, as cycle-in-site's
   README says.
4. **Paste your repo's address:** written to the log, so every device knows it.
5. **Name your site:** **Edit site.yaml on GitHub**.
6. **Your site is on its way:** its Pages address; posts from cycle-in come with W2.

It's ticked from the log (a site is set). Because the address syncs, **Again** on any device picks up
at *Name your site*. O10's steps and O11's now share one frame (`ui.guide`).

**Checks.** 303 unit (6 new: pasted addresses either way round, refusals, the links, last-wins and
clearing through the reducer, the tick), 106 e2e (1 new, the whole walk with a bad address, a
reload, Again, and replacing the address with a Pages one; the What next? tests now expect three
entries). Not ticking the site from the log fails the e2e test. Screenshots on a phone, both themes.

**Next:** a PR with auto-merge (Ryan can try it with a real repo; his own site is
`randallard/cycle-in-site`). W2 (publish a post) follows, and is 7561's call to make with
Ryan. O12 waits on R2; R1 is to be discussed.
