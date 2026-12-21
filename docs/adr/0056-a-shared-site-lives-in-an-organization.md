# ADR-0056: A shared site lives in an organization
- Status: Accepted
- Date: 2026-12-20
- Deciders: Ryan (story W18, "Organization only", from a menu, 2026-12-20); drafted by Claude; accepted by Ryan 2026-12-20

## Context
Story W18: two people keep one site, each posting from their own cycle-in. A site is a repo (ADR-0035),
and publishing in one tap uses a fine-grained key scoped to that repo (ADR-0046). GitHub's
fine-grained keys reach only repos their maker owns, or repos of an organization the maker belongs
to. A collaborator on another person's repo can push to it by hand, but can't make a key for it.

Ryan made a site in his own account to share, and found that his partner could only be added as a
collaborator.

## Decision
**A shared site is made in a free GitHub organization that both people belong to.** *Share a site
with someone* walks making the organization, the site in it from the starter, and inviting the
partner. Each person makes their own key for it. The quick start only makes new shared sites: it
never moves an existing one.

## Alternatives considered
- **A collaborator on a site in your own account:** nothing new to make, but the partner publishes
  only through GitHub's own page, never in one tap.
- **Offering both ways:** more to explain, for a way that's worse for the partner. Ryan chose one.
- **Moving an existing site into the organization:** its address would change, as cycle-in's did
  (W15). Ryan chose new shared sites only.

## Consequences
- Both people publish the same way, each with their own key, which either can revoke.
- An organization is one more thing on GitHub, owned by whoever made it. Its owner may have to approve
  the members' keys.
- The site's address is the organization's: `<org>.github.io/<site>`.
