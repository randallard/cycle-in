# 2026-12-13 (33): M4, photos backed up on their own, at most 35, and the style question

Story [M4](../stories.md) as revised in entry 32, on `m-what-moves-me`, after the stories commit
(`a3dd72d`).

**The photos file.** `src/core/photobundle.ts` writes and reads a `cycle-in-photos` file (version 1):
the exporting device's style, then each photo with its id, when it was added, its size, its subject,
its credit, and either the picture as base64 JPEG or, for a photo shown from its link, the link. Its
tone isn't carried; the importing device measures it again from the picture (`readPhoto`), which also
proves the picture is one. A record that can't be used is skipped and counted, and so is a repeat;
a file from a newer cycle-in is refused with "Update this one (reload the page)". The event bundle is
untouched: same format, same version, no photos in it (an e2e test checks its export).

**One Import button.** The board's Import reads the file's `format` and passes a photos file to the
background code, which opens the Background dialog to say how it went. The dialog has its own
**Back up and move** section too: **Back up photos** (a download named `cycle-in-photos-<day>.json`,
with its size said, and the folder suggested over 20 MB) and **Import photos…**.

**Changed since the last backup** is derived, not a flag: `photosFingerprint` (which photos, and each
one's subject) is stored when a backup is made, and the offer *"Your photos changed. Back them up?"*
shows while today's fingerprint differs. An import that leaves the device holding exactly what the
file holds counts as backed up, since it came from one (seen in the screenshots: the offer appeared
straight after an import).

**At most 35.** `mergePhotos` adds what isn't here, in the file's order, until the device holds 35,
and counts what was already here and what didn't fit; a property test shows it never passes 35,
never adds one twice, and accounts for every photo. Adding a 36th any way (upload, link, example,
search) says *"You have 35 photos. Remove one to add another."* The list's heading says "(n of 35)".

**The style question** (`styleQuestion`) is asked only when the file says a style and this device
differs. A device that has chosen gets *"Your other device shows photos as window; this one uses
none."* with **Keep none** and **Switch to window**. One that never chose gets all three. "Never
chose" means no stored style: the radio shows Frosted panels checked by default, but clicking it then
changes nothing, which an e2e test tripped on. The question lives in the dialog's reducer (`ask`),
and a property test shows only an import raises it, and an answer or closing clears it.

**Why the dialog, not the status line:** T3's Undo button on the board's status line is on main,
not on this branch, so the status line here has no buttons. The dialog is where photos are changed
anyway.

**Checks.** 250 unit, 66 e2e (6 new in `e2e/photos-backup.e2e.ts`: a backup carried to two fresh
devices, re-import, the event bundle through the same button, the limit with a 36-photo file, a
newer file refused), lint, casts, docs. Mutation-checked: with the limit on adding off by one, the
limit test fails.

**Next:** K1 and K2 (a backup plan for the data, email to yourself), then R1. This branch should take
main in before its PR: main has T1–T4 and Epic W, and the adr README rows will need merging.
