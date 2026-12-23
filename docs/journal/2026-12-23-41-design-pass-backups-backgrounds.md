# 2026-12-23 (41): design pass on backups and backgrounds (K, M)

Next in Ryan's design pass (journal 40), by agreement with the tenx session (Ryan: "Yes"): this
session takes backups and backgrounds, and tenx takes sharing. Branch `design-backups` (worktree
`~/Development/cycle-in-wt-design-backups`, from `b185d56`).

**Found** (headless Chromium, 390 and 1280 wide, light and dark):
1. **Keep this safe** (K1) asked its two questions as boxed radio lists with small hints run on after
   each label, which wrapped awkwardly on a phone ("…you sync Google / Drive, iCloud Files…").
2. The **Background** dialog put the device settings first (style, changing photos), then Add a photo,
   then backing up, and **Your photos** last: on a phone, a photo just added was a long scroll away.
3. After choosing a new photo's subject, *Added. Tap where the subject is.* stayed on.
4. Each photo read *Uploaded Dec 23, 2026, 12:12:48 PM · showing now*.
5. The how-to for filing backups in email (`backup-help.html`) reads well; nothing to change.

**Ryan chose:** photos first; tap choices for the backup question, with both questions in view.

**Built:**
- **Keep this safe:** *How?* (Email it to yourself, recommended / A folder you sync) and *When should
  I remind you?* (Once a day, recommended / Twice a day / Every 10 changes / Once a week) as tap
  choices like Add item's, two to a row, with one plain line about the one chosen (CSS `:has`, no
  script). Same form in the QuickStart's last step. The radios' names lost "(recommended)" and
  "Save it to"; the e2e tests say so.
- **Background:** Add a photo (Upload is the primary button), then Your photos as a grid of
  thumbnails, the one showing outlined and marked *Showing now*, each with Subject… and Remove; then
  **On this device**: Style (Frosted panels / Window / None, with a line about the one chosen) and
  *A new photo* (Each time I open cycle-in / Once a day), Fade photos in; then Back up and move.
- Under each photo, its source and day and time without the year or seconds. The buttons' names keep
  them, since several photos are often added in a day.
- `dialogReduce`'s `done-editing` keeps a message only when it's a warning (the link-only note).
- CSS: the K1 block's form rules and the `.bgd-style`/`.bgd-list` rules changed in place.
- 421 unit and 396 e2e (light, dark, pixel) pass; axe is clean, with and without a photo.

No ADR: what's asked and when is unchanged (K1, M1, M2, M4, M6); only how it's laid out.

Ryan passed it on his phone (preview on :10002) and approved the commit and PR. Tenx was told what
in style.css changed in place.

**Next:** merge main into whichever of #174, #175 and this PR are still open as the others land (the
board PR moves the top bar's Back up and Import backup… into More). Then ask Ryan and tenx for the
next story: posts and your site (O11, O13, W) is what's left besides sharing.
