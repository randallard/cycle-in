# 2026-12-13 (14): The example backgrounds are in

Ryan downloaded the StockSnap picks by hand from his own browser (Claude opened each source page in
a Chrome tab for him; Cloudflare lets a real browser through). One of the 14 picks, garden-5
(Flowers Garden by Brooke Cagle), had gone: its StockSnap page now redirects to the home page. Ryan
chose to leave it off rather than replace it, so there are **13 examples**.

**Credits.** StockSnap's download offers a credit snippet in the form *Photo* by *photographer* on
*StockSnap*, each part linked. Rather than collect 12 snippets, the author link was read off each
open photo page; every photographer matched the name recorded at picking time.
[`example-backgrounds.md`](../example-backgrounds.md) now has an author-page column, and the app can
build the same credit from it.

**The files.** Each download was checked against its recorded size and looked at in a contact sheet.
All matched. They were resized into `public/backgrounds/<key>.jpg` (Vite serves `public/` as-is
under the `/cycle-in/` base): at most 2000 pixels on the long side, which is M1's limit for any
stored photo and above M3's 1920 minimum, with EXIF stripped (the tea photo turned upright first),
progressive JPEG at quality 82. 3.3 MB for all 13, against about 60 MB of originals. The originals
stay in Ryan's `~/Downloads`.

Not committed: the photos and these doc changes wait for Ryan's look.

**Next:** build M1 with its ADR (photos in IndexedDB, not the repo; the examples are the one
exception, shipped in `public/backgrounds/`), then M2–M4, then R1.
