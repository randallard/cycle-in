# 2026-12-13 (20): ADR-0035 proposed for W1

Ryan said *"Yea"* to writing W1's ADR.

**[ADR-0035](../adr/0035-the-public-site-is-its-own-repo-from-a-template-written-with-no-token.md),
Proposed:** the public site is its own repo created from a `cycle-in-site` template.
- cycle-in writes posts with prefilled-file links and holds no token, as R2 decided.
- The site's address is a `site-set` event in the person's own log, never in the code, so a fork
  starts with no site and its owner makes their own.
- Alternatives it records:
  - posts in the cycle-in repo, which forks would copy;
  - a token in cycle-in, which would be its first credential;
  - WordPress;
  - the address in build config, which every fork would have to edit and which wouldn't sync.

## Next
1. Ryan accepts or changes ADR-0035.
2. Then build W1:
   - create the `cycle-in-site` template repo, which needs Ryan's go, since it's a new public repo;
   - add the `site-set` event and the "Start your public site" step in cycle-in.

**Later the same day:** Ryan accepted ADR-0035 as written (*"Yea"*).
