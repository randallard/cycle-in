# 2026-12-13 (31): M3, the QuickStart opens on picking a background

Story [M3](../stories.md), on `m-what-moves-me`, after M2 (`223f16b`).

**What it does.** On a device with no photo yet, the QuickStart's first step is *"Let's pick a fun
background: something that moves you, keeps you going, or just puts you in a good mood."* It offers
four choices of the same size: **Upload your own**, **Pick an example**, **Search for one**, **Skip**.
A photo added there is shown at once and the walkthrough goes on to *"Want help getting started?"*,
so the welcome isn't said twice. Back returns to the first step, which then says one was picked and
offers **Go on**. A device that already has a photo starts at the welcome, as before.

**Examples.** The 13 photos in `public/backgrounds/` are listed in `src/core/photosearch.ts`
(`EXAMPLES`) with alt text, a subject (the pug's face and the retriever's head; the rest centred)
and the credit from `example-backgrounds.md`. A unit test checks each against that file and that
its photo and a small copy exist. The grid loads `public/backgrounds/thumbs/` (480 pixels, 276 KB
for all 13), so a phone doesn't fetch 3.3 MB to choose. Picking one fetches the full photo and adds
it like an upload.

**Search** asks Openverse for CC0 and public-domain photos only (`license=cc0,pdm`), anonymously:
no key, so nothing secret in the public site. Checked today: it allows calls from any site, with
limits of 100 a minute and 1,000 a day. `parseHits` keeps only results with an image, a page, a
size and one of those licences, with web addresses only (`isWebLink`). It puts photos at least 1920
pixels on the long side first, and marks the rest **soft** ("may look blurry on a big screen"). A
pick is added through M1's link path: a copy when the site shares one, else shown from the link. A
refusal (429) or a failure is said on the step, which stays put.

**Credit.** A photo from an example or a search keeps its credit (`StoredPhoto.credit`): "*title* by
*photographer* on *site* · *licence*", each linked where it has an address. It shows only while
peeking, bottom left, on a dark band (white on 72% black, over 9:1 on any photo). A tap on its links,
or Tab to reach them, doesn't end the peek. The Background dialog names such a photo by its credit.

**Nothing in the log.** The background is a setting of this device (ADR-0031). The walkthrough
remembers only how it was chosen, and a property test shows that the plan, and so the events, are
the same whichever way that was.

**Not built: the QR code.** On a computer the story wants a QR code that opens cycle-in on the phone.
cycle-in has no runtime dependency today, and a QR encoder is either the first one (such as
`qrcode-generator`, MIT, no dependencies of its own) or about 300 lines written here, which no test
here could decode. That's Ryan's decision; the story stays open on it.

**Found on the way:** `label.do` and `button.do` set `flex: none` and a 0.75rem font, which beat the
QuickStart's own rules. The four choices now sit in a grid (`.qs-card .qs-even`).

**Checks.** 240 unit, 60 e2e (8 new in `e2e/background-pick.e2e.ts`, Openverse stood in for by
`page.route`, axe clean on the examples and the results), lint, casts. Mutation-checked: with the
sharp-first sort removed, a unit test fails; with the credit never shown, the e2e fails.

**Next:** the QR decision, then M4 (export and import carry the photos), then R1.
