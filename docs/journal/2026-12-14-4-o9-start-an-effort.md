# 2026-12-14 (4): O9, start an effort (go straight to tasks)

Story [O9](../stories.md), on `o8-what-next` with O8 and O10, all uncommitted. Ryan, 2026-12-14:
build it with "Go straight to tasks" for now, since R1 (which "Research it first" opens) is in a
stash waiting to be discussed.

**What it does.** **Start an effort** is now on the What next? card. It opens the walkthrough on
**"Is there an effort you'd like to start?"** → **"Anything you already do that belongs under it?"**
(a tick box for each category already in use) → **"What's a first task for it?"**, the walkthrough's
own task steps, or **Not yet** → **Here's what I'll add**, which lists the effort and what goes
under it as well as the items. Then O7's backup step if there are items and no plan, and You're set
up with What next?, where the effort is now ticked.

**How.** The walkthrough reducer gains two steps (`effort`, `effort-under`) and a start,
`startEffort`. `plan` returns `arrange`: the effort's `category-labeled`, then a `category-placed`
for each chosen category and for the task's category. The app writes those before the items. That
goes beyond ADR-0024's rule (only what the add form and C2 write), so **ADR-0041 (Proposed)**
widens it to "only events another screen already writes", B2's arrange form included; it
supersedes ADR-0024 once accepted.

**Found on the way.**
- The tick boxes first sat centred above their names, because the walkthrough's form styles stack
  every label. They now sit beside them.
- The O8 tests assumed a card with one entry. With two, the card rightly stays until both are done;
  the device test now finishes by labelling a category an effort and checks the card goes.
- That test left the page straight after Save once under load, before the label was written; it now
  waits for the saved label.

**Checks.** 297 unit (4 new: the arrangement and that the reducer puts the task under the effort; no
task; bad names; the core walkthrough plans no arrangement; the walkthrough's properties now start
from the effort too), 104 e2e (2 new). Not placing the task under the effort fails a unit test.
Screenshots on a phone, both themes.

**Next:** Ryan tries O8, O9 and O10 and accepts or changes ADR-0041; then a PR. After that, O11 waits
on W1 and O12 on R2; R1 is to be discussed.
