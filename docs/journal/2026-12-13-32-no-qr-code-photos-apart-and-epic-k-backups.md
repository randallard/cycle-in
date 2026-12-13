# 2026-12-13 (32): no QR code, photos backed up apart, and Epic K for backups

Ryan's decisions after M3 (`e5a9dfe`), talked through in one sitting.

**The QR code is dropped from M3.** It was to send people whose photos are on their phone to start
there, but nothing would have joined the two devices: the phone would start empty, and the computer
would stay without a photo until M4. Ryan: *"choose one background for now then add from their
phone later we don't want them to wait too long before they get used to the export import anyway"*.
So M3 is complete as built, and the open question in the M3 entry (-31) about a first runtime
dependency for a QR encoder goes away with it.

**Backups get an epic of their own (K, "keep it safe").** Ryan: *"right after they make any progress
they should choose a backup strategy and we should have one we strongly recommend"*, and *"the
schedule is most important"*. The recommendation is to email it to yourself; the same email is how
you move to another device. Three things shaped the stories:
- A web page can't send email. The share sheet gets a backup into a ready-to-send email in a few
  taps on phones, Macs and Chrome on Windows; Chrome on Linux has no file sharing, so there it's a
  download and a blank email, with the file attached by hand. So each email backup takes a tap,
  and "the schedule" means when cycle-in asks, and only when something has changed. The plans are
  once a day (the default), twice a day, every 10 changes, and weekly.
- The event log only grows, so each backup holds everything in the ones before it: the newest is
  all a restore needs. Auto-deleting old ones (K2) is a nicety: Outlook's Sweep can, Gmail needs an
  Apps Script, iCloud can't.
- A paid service that keeps backups (Ryan: *"in the future we can add a premium service"*), or W7's
  sender on the home box, would need no tap. Either would be the first thing cycle-in runs on a
  server, so K3 is Proposed, with no date.

**Photos are backed up apart from the data.** Ryan: *"people aren't going to need to change their
backgrounds as often as we want to backup data"*. M4 is revised: today's data export is unchanged
(no new bundle version), and photos get a file of their own, offered right after they change, never
on the data's schedule.

**At most 35 photos.** Talked through at 10 and 20; Ryan chose 35. Measured: the 13 examples
average 252 KB, the largest 407 KB, and a file stores them as text, a third bigger. So a full
photos file is about 12 MB, 19 MB at worst: under Gmail's 25 MB, close to the 20 MB some providers
allow. M4 says the file's size, and suggests the folder option over 20 MB. With one photo a day
(M2), 35 is five weeks before one repeats.

**Order:** M4 (photos export, the limit, the style question) → K1 and K2 → R1. K3 waits.
