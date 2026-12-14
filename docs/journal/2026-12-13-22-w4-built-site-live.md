# 2026-12-13 (22): W4 built, and the site is live

**Where things stood:** Epic W's stories were in `docs/stories.md` (#86, #88), and ADR-0035 put the
public site in its own repo, randallard/cycle-in-site.

**W4 is built there.**
- `pnpm build` turns `site.yaml` and `posts/` into a static site: the home page, and pages for
  each post, item, category and tag. It also makes a not-found page and Atom feeds for the site,
  each category and each tag.
- It went in as cycle-in-site PR #1. That repo's own ADR-0012 (the post format) and ADR-0011
  (themes) cover it, and its journal entries 2026-12-13-3 and -4 give the detail.
- PR #1 merged before its CI finished, because cycle-in-site's main had no branch protection.
  CI's axe run then flagged YouTube's own player inside a video post. PR #2 makes the tests
  answer YouTube requests with a stand-in page.
- cycle-in-site's main now has the same protection as cycle-in's: the same eight required
  checks, so auto-merge waits for them.

**Pages is on** (Ryan: *"Mark W4 built and turn on Pages"*). The source is GitHub Actions, the
`DEPLOY_PAGES` variable is `true`, and main's CI deployed it. The site is at
https://randallard.github.io/cycle-in-site/ and shows the template's defaults with no posts yet.
The feeds, stylesheets and not-found page all answer.

W9's footer credit is in as well. It links to this repo until the splash page is built.

## Next
1. **A first real post on the site, and a Bridgy Fed check.** The site is meant as the
   template; whether Ryan's own site is this repo or a copy of it is still to decide.
2. **W1 here:** "Start your public site", with the `site-set` event.
3. **W2 and W3:** publishing a post and its images from cycle-in.
