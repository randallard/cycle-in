# 2026-12-20 (17): O15, where your things are kept

Ryan: *"making sure it's clear to people that none of the general tasks go into the cloud at all
only on their browser storage and into the backup files that they have complete control over"*.

## What's built

- **A page at `#kept`** (`src/ui/kept.ts`): everything stays in this browser; backups are files
  you send where you choose; and a list of what does leave, each only when you ask (a published
  post, GitHub with a key, Openverse search, a photo from a pasted address, cycle-in's own example
  photos, a backup you send). Its last line: the key is never in a backup or a post.
- **Linked** from the first QuickStart screen (the background step, the one that says "Welcome to
  cycle-in"), from both welcome screens, and from the board's and History's footers. It's one shared
  line, `KEPT_LINE`.
- **It goes over everything and closes nothing**, so a form or quick start open underneath is still
  there when you come back (the hash handler returns before `closeForms`). **← back** goes back to
  where it was opened, or to the board when it was opened straight from a link.

## Kept honest by a test

`KEPT_NETWORK` names each file that reaches the network and what it sends. `kept.test.ts` scans
`src` for `fetch(`, `sendBeacon`, WebSocket, XMLHttpRequest and EventSource, and fails if the set of
files differs. A new kind of network call can't ship until the page says what it sends.

Checked against the code before writing it: the key lives only in this browser's storage, not in
the event log a backup carries; a backup leaves by the share sheet, or as a download plus a draft
email to yourself (`src/shell/backup.ts`).

## Caught by the full suite

The footer link came out in the browser's default blue, which failed the contrast check over a
background photo (`background.e2e.ts`). It now takes the footer's own colour, underlined.

## Ryan's check on the phone (2026-12-22)

Ryan: *"when i click the footer link it shows the new page already scrolled down"*. The app swaps the
page's contents and the scroll stayed at the footer. It now opens at the top, and going back returns
to the same place. Going back also used to close an inline form left open; now it doesn't.
