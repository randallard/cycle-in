# ADR-0031: Photos live in their own IndexedDB database, outside the event log, the bundle and the repo
- Status: Accepted
- Date: 2026-12-13
- Deciders: Claude, building story M1; accepted by Ryan 2026-12-14. The direction comes from the Epic M
  journal ([2026-12-13 (13)](../journal/2026-12-13-13-epic-m-a-photo-behind-the-app.md)): photos are
  stored in IndexedDB, never in the repo or the event log.

## Context
Story M1 ([stories](../stories.md)) puts one of the person's own photos behind the app. A photo is
large (a few hundred KB once resized to 2000 pixels), personal, and a setting of how one device
looks, not a record of what was done. The event log (ADR-0003) is append-only, merged by event id
on import, and exported whole as the sync bundle. [ADR-0020](0020-indexeddb-is-the-store-ahead-of-the-sync-decision.md)
already makes IndexedDB the store. The repo is public, and the site is on GitHub Pages, which can't
keep anything private on a personal account.

## Decision
- **Photos are stored in a second IndexedDB database, `cycle-in-photos`**, with one object store,
  `photos`, keyed by id (`src/shell/photos.ts`). The event store's database (`cycle-in`) is unchanged,
  so its version doesn't move and an older copy of the app opens it as before.
- **A photo is a plain document, changed in place and removed outright:** its resized JPEG (as a
  Blob), its size, its subject point, its tone (ADR-0032), and the link it came from, if any. Setting
  the subject overwrites it; removing deletes it. No events, so no history of photos.
- **A photo from a host that won't share it (no CORS) is stored without a copy**, as its link only,
  and shown straight from there. The dialog says it may stop working.
- **The style (frosted panels, window, none) is a setting of this browser**, in `localStorage`
  (`cycle-in.backdrop-style`), read before the first paint. It isn't in either database.
- **Nothing here goes in the export bundle.** Carrying photos and asking about the style on import
  is story M4, which will decide its own format.

## Consequences
- The event log and bundle stay small and photo-free, and nothing about a photo can reach the
  public repo.
- Clearing the site's data removes photos with everything else. Until M4, photos don't move
  between devices.
- A second database means a second `open`. It runs alongside the first at start-up, which is cheap.
- Promotion condition: if M5 syncs photos through a private repo, that sync reads and writes this
  database; whether photos then need ids that are stable across devices is decided there.
