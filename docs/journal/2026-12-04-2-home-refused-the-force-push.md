# 2026-12-04 (2): home refused the force-push, so C3 reaches it by the merge

A correction to [the previous entry](2026-12-04-1-c3-checked-in-the-app.md). That entry says
`c3-visits` was force-pushed to `data`. It wasn't. acer's home refuses non-fast-forward pushes
(`remote rejected … (non-fast-forward)`), by design, so `data`'s `c3-visits` still holds the old WIP
`74282fe`. C3 (`4cb7297`) is on GitHub as PR #53 and on tenx's checkout.

Ryan chose to wait for the merge rather than push the commit home under a new branch name.

## Next
1. Merge #53.
2. Fast-forward `main` and push it home (`gr push --only cycle-in`). That carries C3 to `data`.
3. Delete `data`'s stale `c3-visits` once C3 is on `data`'s `main`.
4. C4: a check-in's link becomes optional.
