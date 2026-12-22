# 2026-12-22 (1): W18, a partner has to be allowed to write

Found while shaping S2 (private sharing), by asking what a new organization member can do. GitHub's
docs ([base permissions](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization)):
*"By default, members of an organization will have Read permissions to the organization's public
repositories."* W18 never changed that. A partner could join and make a key, but publishing would have
been refused. The e2e tests mock GitHub, so they couldn't show it.

- **The invite step** now starts with *Member privileges → Base permissions → Write*, with a link.
  It's set once and covers every repo in the organization. The other way, adding the partner to the
  one repo, can only be done after they've joined, so it would mean coming back.
- **Approval, settled** ([token policy](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization)):
  by default an owner's own key needs no approval, and a member's does. The invite step says so as a
  thing that will happen, not one that might.
- **A refused publish** now mentions both causes. A public repo can be read by anyone, so checking the
  key when it's added can't catch either.

Still to see on the first real partner: that the whole path works.
