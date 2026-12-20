# 2026-12-20 (2): the move, rehearsed

Ryan asked what would make the test of the old address identical to the real move. The answer was to
transfer a real site, so Ryan made the organization, `rk-cycle-in`, and `Test-site-2` (a throwaway) went to
it and back.

## What happened
| | |
|---|---|
| Old address after the transfer | Still up at 17 seconds, 404 at 26 |
| New address | 404 until the CI workflow was run again by hand; up 79 seconds after that |
| A folder at the old path, pushed after the transfer | Served 43 seconds after the push |
| Both at once | The folder at the old address, the site at the new one |
| Old repo link | Redirects to the new one |
| Came across by itself | Pages set to workflow, `DEPLOY_PAGES`, the `github-pages` environment, Actions permissions |
| Changed by itself | The repo's homepage link was filled in with the new address |

**So ADR-0053's plan holds:** the old address serves a folder where a project site used to be.

## Undone
The folder is removed and `randallard.github.io`'s files are as they were. `Test-site-2` is back on Ryan's
account, its page identical to the copy saved before, and its homepage link cleared again. The
organization is empty.

## For cycle-in's transfer
1. Transfer, then run CI on main by hand, since nothing redeploys by itself.
2. Push the `cycle-in/` folder to `randallard.github.io` straight after the transfer. Expect the old address
   to show nothing for a minute or so. Whether it can be pushed beforehand, to shorten that, wasn't tried.
3. Check what `Test-site-2` didn't have: branch protection on main (pull request required, up-to-date
   branch, eight required checks), auto-merge, and secret scanning with push protection. Then turn
   Renovate on for the organization.
4. Point the `origin` remotes on each machine at the new address. The old one redirects meanwhile.

## The policy on an iPhone
Ryan's checks of the live site all passed: the background, the board, adding a background both ways, photos
in a post, and a backup with its help page. That was the last open question on ADR-0052.

**Next:** build the moved notice and the copy for the old address (W15).
