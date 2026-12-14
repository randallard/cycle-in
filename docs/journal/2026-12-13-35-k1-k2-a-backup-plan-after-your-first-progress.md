# 2026-12-13 (35): K1 and K2, a backup plan after your first progress

Stories [K1 and K2](../stories.md), on `k-keep-it-safe`, branched from `m-what-moves-me` just before
#89 merged Epic M (M1–M4) and B2 into main. #74 was marked merged with it.

**When it asks.** Once there's something to lose (any event but the board's own `impression-shown`,
which it writes by itself on every look), the board shows **Keep this safe** under the status line:
how (*email it to yourself*, recommended and preselected, or *save it to a folder you sync*) and when
to remind (*once a day*, recommended and preselected; twice a day, split at 5 pm; after every 10
changes; once a week). **Back up now** saves the choice and makes the first backup. **Not now** puts
the question off until the next day. It's a panel on the board, never a pop-up.

**When a backup is due** (`backupDue` in `src/core/backup.ts`): never when nothing has changed since
the last backup; otherwise by the plan. Changes since the last backup are the change count now less
the count stored then; the log only grows, so that's exact. The board then shows *"1 change since
your last backup"* with **Back up now** and **Change plan**. The top bar always has **Back up**.

**Sending** (`src/shell/backup.ts`). Where the browser can share files, the share sheet takes the
file (`cycle-in-backup-<day>.json`), titled *"cycle-in backup <day>"*. Putting the sheet away makes no
backup and says so. Elsewhere (Chrome on Linux, and headless Chromium in the tests) the file
downloads, and for email a draft opens with that subject and a line saying to attach the file: an
email link can't carry one. A download counts as backed up, since cycle-in can't see what happens
next.

**Where it's kept.** The plan, the last backup (when, and the change count then) and "Not now" are
this device's settings in `localStorage` (`cycle-in.backup`, `cycle-in.backup-pending`), never events.

**K2** is a static page, `public/backup-help.html`, linked from the question: a folder and a filter or
rule on the fixed subject for Gmail, Outlook and iCloud Mail; clearing old ones with a Gmail Apps
Script (moves to the Bin mail labelled `cycle-in-backups` over 7 days old, on a daily trigger) and
Outlook's Sweep. Checked against Microsoft's support page: Sweep works by sender, so with yourself as
the sender it has to be run inside the backups folder, and its age option is 10 days; the page says
to check the wording in your own account. iCloud can't delete by age.

**Checks.** 288 unit (12 new: plans, changes, settings), 88 e2e (4 new in `e2e/backup.e2e.ts`: no
question before progress, Not now until tomorrow, the downloaded file and the next day's reminder,
Change plan, the share sheet and cancelling it with a stand-in `navigator.share`, and the help page
with axe), lint, casts. Mutation-checked: with Not now ignored, a unit test and an e2e test fail.
Screenshots over a photo in both themes: the panel and the line take the frosted backing.

**Next:** a PR with auto-merge, then R1.
