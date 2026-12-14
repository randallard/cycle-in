# 2026-12-14 (7): W3, photos in a post

Story [W3](../stories.md), on `w3-post-images` from main after #96 (W2) merged. Ryan accepted
ADR-0042 at the start; ADR-0041 isn't the post format (it's the QuickStart's event rule), so it
stays Proposed.

**Reused M1.** `readPhoto` in `src/shell/images.ts` already decodes a photo, turns it upright,
resizes it and re-encodes it as JPEG through a canvas. A canvas keeps pixels only, so that redraw
is what takes the location out. It now takes an optional long side; posts use 1600 px.

**One commit, not two.** The site's build (its `src/build.ts`) refuses a folder with no `index.md`
and a post whose `images` aren't in its folder. So neither order of two commits works: the first
would break the build on main. A post with photos is saved as files (`index.md`, `photo-1.jpg`…),
one Save link each plus Save all (the share sheet where the browser can share files, otherwise one
download each), and added together on GitHub's upload page for `posts/<folder>`. A post without
photos keeps W2's single prefilled link. I haven't confirmed on a real repo that the upload page
opens for a folder that doesn't exist yet; it's the first thing to check when Ryan tries it.

**The post.** `images: [{"file": "photo-1.jpg", "alt": "…"}]`, one line of JSON (a YAML flow
mapping). At most 6 photos, each with a required description (the site requires `alt`), at most
200 characters. Files are always renamed `photo-N.jpg`, so a phone's `IMG_0042.HEIC` never reaches
the repo by name.

**Checked.** 1,828 random posts with photos through cycle-in-site's real `parsePost` (cloned to the
scratchpad): none refused, every `images` read back exactly. The e2e test gives a real photo an
Exif block with a GPS entry (ImageMagick reads it as `GPSLatitudeRef: N`) and a marker string; the
saved `photo-1.jpg` has neither, and is 1600 wide. Mutation: keeping the original file fails it.
Layout fix found by screenshot: a `<fieldset>` is min-content wide by default, so the photo box ran
off a phone screen until it got `min-width: 0` and a `minmax(0, 1fr)` column.

**Tests.** 309 unit, 116 e2e.

**Next.** W5, share links on every post (in cycle-in-site). Back to, later: the pasted site address
and its path.
