# 2026-12-13 (21): W8 ads and W9 credit, added to Epic W

**Where things stood:** after ADR-0035 merged (#87), randallard/cycle-in-site was created from
`cr-ci-cd-rust-typescript-template` (Ryan: *"Yea"*).
- It was bootstrapped with its own ADR-0001 to ADR-0010, all accepted.
- It's pushed to its main (`c1b9dd8`) and marked as a GitHub template.
- Its own journal has the interview.

Ryan then raised three things for the site:
- **Blog formatting:** themes. GitHub Pages' native route is Jekyll themes. cycle-in-site
  builds its own site (its ADR-0008), so it gets the same idea from config: a theme folder of
  layouts and a stylesheet, picked by one config line, with CSS-variable overrides in
  `custom.css`. That's an ADR in cycle-in-site.
- **Ads** (*"some custom banners as well as the option for ad services"*): story **W8**.
  - Custom banners from config first: no script, no tracking.
  - Then an ad service behind config.
  - Before the ad service goes on: a custom domain (AdSense's `ads.txt` must be at the domain's
    root), a consent banner for readers in the EU and UK, enough posts to pass review, and the
    question of GitHub Pages' terms.
- **Attribution** (*"Maybe not required... but maybe... a Simple link to a cycle in splash
  page?"*): story **W9**.
  - A "Made with cycle-in" footer line, on by default and off with one config line.
  - It needs no tracking.
  - It points at a new splash page in cycle-in's Pages site, which says what cycle-in is and
    links to the app, the site template and the repo.

Ryan said *"Yes"* to adding W8 and W9 and writing the themes ADR.

## Next
1. The themes ADR in cycle-in-site, with banner, ad and credit slots in every layout.
2. Then W4, the site build, in cycle-in-site.
