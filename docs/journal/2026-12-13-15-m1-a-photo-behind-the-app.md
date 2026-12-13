# 2026-12-13 (15): M1 built, a photo behind the app

Story [M1](../stories.md), on `m-what-moves-me`, with
[ADR-0031](../adr/0031-photos-live-in-their-own-indexeddb-database.md) (photos in their own
IndexedDB database) and [ADR-0032](../adr/0032-frosted-panels-are-as-clear-as-the-photo-allows-at-aa.md)
(how see-through the frosted panels can be), both Proposed for Ryan. The ADRs are numbered 0030 and
0031 because main already holds 0028 and 0029, which this branch doesn't have yet.

**What's there.** The board's top bar has **Background…** and, once a photo shows, **Peek**.
Background… opens a dialog (a native `<dialog>`, outside `#app`, so the app's renders never touch
it) with the style for this device (frosted panels, window, none), upload, paste a link, the photos
with Subject… and Remove, and the subject step, which opens by itself after each add: tap the
photo, nudge with the arrow keys, or "Use the centre". The newest photo shows; M2 replaces that
with a new one per open and per day. Code: `src/core/backdrop.ts` and `contrast.ts` (pure),
`src/shell/photos.ts` and `images.ts`, `src/ui/backdrop.ts`, the styles at the end of `style.css`.

**Links.** A link is sorted before anything is fetched: Instagram, Google Photos, Facebook and
Pinterest links open a page, so they're turned away with "save it and upload it". Any other link is
fetched with CORS. If that works, a copy is kept (the Discord case). If the host won't share, an
`<img>` probe checks it's an image, and it's stored as a link only, with a warning that it may stop
working. A link that answers with HTML is told it's a page. Only the same-origin case was tried
here; Discord and a no-CORS host are still to try on a real link.

**What the browser showed that the tests didn't** (screenshots at 1440×900 and 390×844, both
themes, with the example photos):
- **The window style showed no photo on a computer.** The body's solid ground covered the photo
  column. On a phone the band showed only because `#app`'s top margin collapsed through the body,
  so the body's box started below it. Fixed by leaving the body transparent and giving the ground to
  `#app` and the root.
- **A wide photo on a phone was shown whole**: a thin sharp strip, mostly behind the panels. The fit
  rule now shows whole only a *tall* photo on a wider screen (the case M1 names); a wide photo on a
  phone fills, centred on its subject.
- **The top bar overflowed on a phone** with two more buttons; its links now wrap.
- The upload control looked like plain text; it's styled as a button.

**Contrast, the finding Ryan needs to see.** The prototype's frosted panels (68% opacity) fail AA
over a bright photo: about 1.6:1 for the quietest text in the dark theme. ADR-0032 works the opacity
out per photo, from its measured lightest and darkest colours, so every text colour holds AA over
all of it. Every example photo came out at **96–97%**, nearly solid, because nearly every photo has
both a near-black and a near-white patch. The photo shows between and around the panels, and fully
on Peek and in the window style. If that's too little photo, ADR-0032 names the ways to go further.

**Checks.** 225 unit tests (31 new in `backdrop.test.ts`, 4 in `photos.test.ts`), 48 e2e (8 new in
`background.e2e.ts`, light and dark), lint, casts (1 new, registered), docs hygiene. Axe can't judge
text over an image, so `background.e2e.ts` also walks every visible text node and fails on any
without a solid or frosted backing. That check was proved by removing the footer's frosted backing:
it failed, naming the footer's two lines.

**Next:** Ryan tries M1 (a phone over the dev server, and a computer), and accepts or changes
ADR-0031 and ADR-0032. Then M2 (a new photo per open and per day), M3, M4, then R1. #74 (B2) still
needs to merge before this branch can be rebased onto main and opened as a PR.
