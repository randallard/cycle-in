# 2026-12-17 (2): the site steps, from Ryan's phone run

Ryan walked "Start your public site" on production, in Chrome on his iPhone, making
`randallard/RKhetlyr-Quests`. Three things in the steps needed saying (branch
`site-steps-wording`, not committed yet, waiting on Ryan's check):

- **Turn on Pages:** it said "add DEPLOY_PAGES" on a page with two kinds of variable. It now says
  **Repository variables (not environment variables)**. cycle-in-site's build uploads the site in a
  job outside the `github-pages` environment, so an environment variable wouldn't be seen. Also a
  hint that **True** is fine (the phone capitalised it; GitHub compares strings without case).
- **Your site is on its way:** the address shows GitHub's 404 until the first build finishes, and
  nothing said so. Ryan: *"let them know what to expect - a 404 - while the site is building - as
  well a link to the action where they can check it on GitHub."* It now says to expect the 404 and
  links **Watch it build on GitHub** to the repo's Actions page (`actionsUrl` in `src/core/site.ts`).
  It's a plain link so Done stays the step's one main button. "A few minutes" replaces "a minute
  or two"; the first run does CI and deploy.
- The step's last hint still said posts were coming "next (story W2)". W2 shipped on 2026-12-14
  (#96); it now points to **Publish…** on each item's page.

**Checked locally:** types, lint, 311 unit, 118 e2e (the site walk-through now checks the 404 line
and the Actions link).

**Waiting on cycle-in-site's `site-defaults-from-repo`:** "Name your site" can then say the title
and description already come from the repo's name and About, with site.yaml only for changing
them (cycle-in-site journal 2026-12-17-1). Copies made before that keep the old step.
