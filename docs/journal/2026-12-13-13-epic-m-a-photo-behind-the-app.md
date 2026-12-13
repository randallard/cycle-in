# 2026-12-13 (13): Epic M, a photo behind the app

Ryan, 2026-12-13, as the new **top priority**: a store of "what moves me" photos behind cycle-in,
while *"the priority is still being able to see the app"*. The stories are
[Epic M](../stories.md#epic-m-what-moves-me-a-photo-behind-the-app) (M1–M4 Accepted, M5 Proposed).

**The prototype:** `prototypes/d-backgrounds.html`. The real home screen (markup captured from the
app with sample data) over a photo, with a control bar: step through the photos, five styles, fill
the screen or show the whole photo, and peek. It loads the app's own `src/ui/style.css`, so it
follows the app's look in both themes. The page is **not committed**, because it uses Ryan's 10
photos from `prototypes/_bg/` (resized to 2000 px on the long side, 2.6 MB in all). That folder is
listed in `.git/info/exclude`, so it never reaches git, and the repo is public. To look again on
another checkout, put any photos named `01.jpg` … `10.jpg` in `prototypes/_bg/`. It was checked at
phone and computer size, dark and light.

**The five styles:** scrim (photo dimmed toward the ground colour), **frosted panels** (photo sharp,
panels frosted glass), ambient blur, gaps (solid panels, photo between them), and **window** (photo
in a frame: a band on a phone, a column on a computer). Ryan chose frosted panels and window, picked
per device.

**What Ryan's photos showed:** 8 of the 10 are tall phone shots (1848×4000). "Fill screen" on a wide
screen crops them to a band, hence the subject point in M1 and "whole photo" (a blurred copy fills
the sides).

**Decisions in Ryan's words** (2026-12-13):
- Style per device, and on import *"a choice or a reminder of how to switch - would be nice if it
  could be a prompt"* (M4).
- *"I do like the ability to choose the subject of the photo"* (M1).
- *"the photo should change daily and per load - but not per click"* (M2): written as a new photo
  when the app opens and when the date changes, kept while moving around inside it.
- *"go with openverse if you're right"*, and *"go with your example images ideas"* (M3).
- *"I really want people to be able to go back and forth between devices"* (M4, M5).

**Facts checked:**
- Export today carries the event log only, and import merges by event id (`core/bundle.ts`).
  Photos and per-device settings aren't in it.
- GitHub Pages can't keep photos private on a personal account. A private repo's Pages site is still
  public on a paid plan, and access-controlled Pages needs an organization on Enterprise Cloud
  (GitHub's docs). Hence M5: a private repo read and written through the API with a per-device,
  one-repo token.
- Openverse's own docs say requests without a key are allowed and rate-limited. The figures found
  (20 a minute, 200 a day) came from a third-party page and are **unconfirmed**. Check them when
  building M3.
- [ADR-0020](../adr/0020-indexeddb-is-the-store-ahead-of-the-sync-decision.md) already makes
  IndexedDB the store, so M1's ADR is about photos living there (and never in the repo or the event
  log), not about IndexedDB itself.

**Open, for Ryan:**
- Choosing the 4–6 CC0 example photos. Claude offered to pull candidates from Openverse onto a page
  to choose from: a wide calm landscape, an animal, a sunrise or sky, something warm and homey,
  water, a garden.
- M5: whether cycle-in should hold its first credential, and whether phone or computer is the
  primary device.

**Pick up here:** after #74 (B2) merges, rebase `m-what-moves-me` onto main and open its PR (the
stories, PROGRESS and this entry). Then the example photos with Ryan, then M1 and its ADR, then
M2 → M3 → M4, then R1.
