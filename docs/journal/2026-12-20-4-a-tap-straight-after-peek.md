# 2026-12-20 (4): a tap straight after Peek

CI failed on #137, a docs-only change, and on main after #135: peek stayed on after the tap or key that
should have ended it. It was a bug in the app, not only in the tests. Peek began listening for that tap
from a `setTimeout`, so one that came first was missed, and peek stayed until the next one. In the CI
traces the tap or key came within about 30 ms of Peek opening.

It listens at once now. The timer was there so the tap that opened peek wouldn't close it, but that tap's
`pointerdown`, or the key's `keydown`, has already gone by. A new test taps and presses in the same turn
as the opening, which failed every time before the fix, and opens peek with Enter and Space.

On `moved-notice` with W15's notice. 352 unit and 282 e2e pass.
