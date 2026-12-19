# 2026-12-18 (5): M6, no white screen before the photo

Ryan chose options 1 to 3 of story M6 (*"Yeah lets try that"*). On `m6-no-white-screen`.

- **Start dark.** `index.html` carries the ground colour, dark and light, and `color-scheme`, so the
  first paint is never white. `firstpaint.test.ts` keeps it the same as the stylesheet's `--ground`.
  `color-scheme` also gives the browser's own parts (a menu's arrows, scrollbars) the dark look.
- **The list first.** `startBackdrop` returns at once and reads the photos behind the board.
  `backdrop-shown` in localStorage now also says whether there was more than one photo, so the panels,
  the window frame and "Next photo" are laid out from the first draw and nothing moves later. It's
  only written once the photos are read, so an early close can't lose it.
- **Fade in.** Each photo is its own slide, added once decoded and faded in over the last one (half a
  second; at once with reduced motion). The old slide goes when the fade ends, so there's no gap.
- If the photos can't be read at all, the board now still opens; before, nothing did.

**Ryan, after trying it:** *"I like it, but the live version was way quicker and i didn't notice the
white at all"*, so the white was mostly the dev-server preview; production without any of this was
already quick. He asked for the fade to be an option, the dark start either way, and an option to change
the photo only once a day. Background… now has "Changing photos on this device": each open or once a day
(`photoOnOpen`), and Fade photos in, on by default. Each device keeps its own, like the style.

**Found by a failed e2e run:** the dialog's `close` event can come late, after an import has reopened it,
and it then wiped "No new photos…". The handler now ignores it while the dialog is open, and opening
starts fresh by itself. It was there before M6; the e2e sends the late event on purpose.

**The fade costs drawing time.** The same e2e ran about 40% slower with it, and timed out now and then, on
this machine, where the test browser has no graphics chip; with the fade at zero it matched the old
build. The e2e now asks for reduced motion, and one test turns it back on to check the fade. If the
fade stutters on a phone, turning it off in Background… is the answer.

**Can't be fixed here:** what the browser app itself shows before it has asked for the page.

**Checked locally:** types, lint, casts, 336 unit, 150 e2e (two new; one holds the photos back and
checks the board, its layout and the first colour). Filming a slow reload in Chromium, old build and
new, showed no white frame in either (it keeps the old page up until the new one draws), so the white
itself was never reproduced: only Ryan's phone can say it's gone.

Ryan passed it (*"Nice - yes auto merge"*).

**Next:** W10, its ADR first.
