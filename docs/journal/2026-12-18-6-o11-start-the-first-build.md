# 2026-12-18 (6): O11, start the first build

Ryan asked whether the repo defaults work with a new site. The title, author and description do, but
a new repo's first build runs before Pages is on, and keeping the defaults means no commit to start
another. cycle-in-site's CI gets a **Run workflow** button (`site-defaults-from-repo`), and here:

- **Name your site** says there's nothing to edit if the defaults suit you.
- **Your site is on its way** links to the site's CI page to start the first build, for anyone who
  didn't change site.yaml.
- The first two steps say not to worry about the details (Ryan: *"get started without worrying too
  much"*): all the wording is easy to change later. Renaming the repo is the exception worth saying,
  because it changes the site's address. Description on GitHub's form becomes the line about it.

**Order:** cycle-in-site first, or the button isn't in a new copy. Merged 2026-12-18 as its #11.
