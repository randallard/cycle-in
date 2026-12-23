# ADR-0068: An effort links to its research, and research starts from the effort
- Status: Accepted
- Date: 2026-12-23
- Deciders: Ryan Khetlyr (with Claude)

## Context
Research moved to research-kit on 2026-12-15 (Epic R): each effort's research is a repo and site of
its own. research-kit's ADR-0019 gave cycle-in a thin quick start that explains the idea, links to
the walkthrough and records where the research is. It was never built, so cycle-in had no way in to
research, and an effort couldn't say where its research was. B2 already says an effort can hold a
link to it.

## Decision
- **One event, `category-researched { category, url? }`.** The last one wins; left out, the link comes
  off. It's about a category's name and follows renames, as B2's do (ADR-0025).
- **Only a web address is kept,** checked when the log is read as well as when it's typed, because it
  becomes a link and a backup can come from anywhere.
- **It's on the effort's own page:** *Research it…* says what research is, opens the walkthrough, and
  takes the address. After that the page says *research at* with the link. **What next?** offers
  *Research an effort* once there's an effort, and opens the first one without research.
- The steps themselves stay in research-kit's walkthrough. None are repeated here.

## Alternatives considered
- **Walk through the whole setup in cycle-in.** Rejected in research-kit's ADR-0019: two copies of
  the steps drift apart.
- **Fetch `research.json` now** and offer its skills and tasks. Later (research-kit's worklist, step
  9): its shape isn't settled, and no research has reached a decision yet.

## Consequences
- Older copies of the app skip the event, as they do any they don't know.
- The link doesn't go with a shared or handed-over category.
