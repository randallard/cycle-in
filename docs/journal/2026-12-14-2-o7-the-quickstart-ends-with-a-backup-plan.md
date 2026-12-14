# 2026-12-14 (2): O7, the core QuickStart ends with a backup plan

Story [O7](../stories.md), on `o7-backup-in-quickstart` (from main, after the Epic O docs commit
`2fa10e1`). R1's uncommitted work is in a stash, `R1 research notebook + 2026-12-14 docs
(uncommitted)`, to go back on `r1-research-notebook` when R1 is discussed.

**What it does.** After **Add these** writes the items, the walkthrough asks K1's question, **Keep
this safe**, inside its own card: the same choices, the same settings, the same help link. **Back up
now** makes the backup and goes on to **You're set up**, which says what happened (*"Backup saved as
a file. Attach it to the email that just opened…"*). **Not now** goes on too and sets K1's "not now"
for today, so the board asks again tomorrow. Putting the share sheet away stays on the step and says
so. The step has no Back or Close: the items are already written. It's skipped when nothing was
added, and when a plan is already chosen.

**How.** The reducer gains a `backup` step: `confirm` carries `askBackup` (the shell knows whether
anything is added and whether a plan exists), and `backed-up` or `skip` finishes. Back does nothing
there. `backupChoiceHtml` takes `inWalk`, where Not now is the walkthrough's answer. `doBackup` tells
the walkthrough instead of the status line when it's made from that step.

**Checks.** 289 unit (a new property: the step comes only when asked for, can't be gone back from,
and either answer finishes; the existing ones now include it), 94 e2e (3 new in
`e2e/quickstart-backup.e2e.ts`: Back up now with the file's contents, the share sheet put away,
and no step when nothing was added or a plan exists; the QuickStart tests answer Not now, and the
water test checks the board doesn't ask after it). Mutations: never asking fails 5 tests; a Not now
that doesn't hold until tomorrow fails the water test. Screenshots on a phone, both themes.

**Next:** a PR with auto-merge, then O8 (What next?).
