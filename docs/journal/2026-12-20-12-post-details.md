# 2026-12-20 (12): a published post's details (W17)

Ryan published his first post with a key on the live site: *"worked great"*. It made them want a way
from the success line to the build (where Pages shows the address once it's deployed) and to the post.

- **Details** beside *Published…* and on each post on an item's page. The panel shows the post's
  address, its commit, and its build, followed while it runs.
- `post-published` already carried the commit (W11); the state now keeps it on the post, taking only a
  full 40-character id.
- The build comes from GitHub's runs for that commit (`/actions/runs?head_sha=`), with no key, since
  the site repo is public: the site's CI run if there's one, else the first. A new commit may have no
  run for a few seconds, so not finding one is asked again, six times at most. While it builds, it's
  asked every 20 seconds, and only while the panel is open.
- When the build's state comes in, only its line is replaced, so the focus stays where it was (an
  e2e test caught the whole panel being redrawn and losing it).
- A post committed by hand has no commit recorded, so its panel links to the site's builds.

**Next:** Ryan opens Details on the post they just published.
