# 2026-12-20 (3): the notice at the old address

What the old address will show after the move (story W15, ADR-0053), on `moved-notice`.

- **One build, one tag.** `MOVED_TO=https://… pnpm build` adds `<meta name="cycle-in-moved">`, and the app
  shows the notice when it's there. So the copy left behind is the tested build, and the e2e suite tests
  it by adding the tag to the page. `/cycle-in/?moved` shows it on the dev server.
- **The steps tick themselves** from what's been backed up since the last change, with nothing new stored.
- **At the old address the welcome, the backup question and the board's What next? card don't show,** so
  nobody is asked to start there. A device with nothing on it is only pointed to the new address.

**A problem with the ADR's last step.** It has each device clear the old address's data in the browser.
That data belongs to all of the account's sites, so it would erase the others' too. The notice has its own
**Clear this copy…** instead: it empties cycle-in's three databases and its `cycle-in.` settings, and
leaves the rest. It shows only once the data and photos are in a backup and no post is unfinished, and it
asks first. cycle-in can't know that the import worked at the new address, so the question asks that.

Ryan said to commit it and open its PR. **Next:** the backups and the transfer.
