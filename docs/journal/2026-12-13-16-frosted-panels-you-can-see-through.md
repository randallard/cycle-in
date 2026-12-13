# 2026-12-13 (16): Frosted panels you can see through

Correcting entry (15): its frosted panels at 96–97% opacity hid the photo. Ryan, after the
screenshots: *"we lost any image coming through with that opacity try again - i want to see at
least enough detail to make me think of my pets"*. ADR-0032 was still Proposed, so it's revised in
place.

**Why the panels went solid.** Working the numbers showed the faint text colours were the cause.
Over a dark-theme panel, `--ink-3` needs a backing below about 2% luminance, so any bright patch in
a photo forces the panel nearly solid, whatever its opacity. With stronger text colours over a photo,
the room opens up a lot. For a 30% panel and a photo that could be anything:

| | theme's own text colours | stronger text colours |
|---|---|---|
| dark: the photo's brightness behind panels | 17% | 44% |
| light: the darkest grey the photo's blacks lift to | 96% | 64% |

**What changed.** Panels are 30% with a 3-pixel blur. Behind them only, the photo is dimmed (dark
theme) or lifted toward white (light), through `backdrop-filter`, by a level worked out per photo
(`shiftFor`). The text colours over a photo are stronger in both themes. The photo's range is now
read from every pixel of the kept copy, not a 160-pixel copy, since a 3-pixel blur averages almost
nothing.

**Proved on the screen, not only on paper.** The arithmetic assumes the browser applies
`brightness()` and `contrast()` in sRGB, after the blur. A new e2e test uploads an all-white photo
(dark theme) or an all-black one (light), reads the pixel a panel shows from a screenshot, and checks
all four text colours against it. Every one holds AA. With the shift switched off, the same test
fails in both themes: dark text over 77,77,77 and light text over 186,188,191. The text-backing check
also now fails any text on a see-through panel whose colour isn't one of the four covered.

**How it looks** (screenshots of the dog and cat, the pug and the daisies, both themes, computer and
phone): in the dark theme the animals show plainly behind the board, at the dim's 0.44. In the light
theme they show as a pale wash (`contrast(0.22–0.27)`), still recognisable.

**Checks.** 226 unit, 50 e2e (light and dark), lint, casts, docs hygiene.

**Next:** unchanged from (15). Ryan tries M1 on a phone and a computer and decides on ADR-0031 and
ADR-0032. Then M2, M3, M4, R1.
