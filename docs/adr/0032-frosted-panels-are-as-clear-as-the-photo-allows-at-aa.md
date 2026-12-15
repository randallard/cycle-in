# ADR-0032: Frosted panels stay see-through, and the photo behind them is dimmed or lifted just enough for text at WCAG AA
- Status: Accepted
- Date: 2026-12-13
- Deciders: Claude, building story M1; accepted by Ryan 2026-12-14. Ryan chose frosted panels from the
  prototype, and M1 requires text contrast at WCAG AA over light and dark photos, in both themes.
  Revised the same day, before acceptance, after Ryan saw the first version's near-solid panels:
  *"we lost any image coming through with that opacity try again - i want to see at least enough
  detail to make me think of my pets"*.

## Context
The prototype (`prototypes/d-backgrounds.html`) drew frosted panels as the panel colour at 68%
opacity with an 18-pixel backdrop blur. Worked out against the theme's text colours, that fails AA
over a bright photo: in the dark theme `--ink-3` falls to about 1.6:1 over white.

The first version of this ADR kept the photo as it was and raised the panel's opacity per photo
until every text colour held AA. Every example photo came out at 96–97%, because nearly every photo
has both a near-black and a near-white patch. Ryan saw the screenshots: no photo came through.

Two things set how much photo can show. **The faint text colours:** dark-theme `--ink-3` needs the
area behind it darker than about 2% luminance. **The photo's full range:** a panel over pure white
and pure black has to hold for every text colour at once. Axe can't judge text over an image (it
reports it as "incomplete"), so the e2e check alone can't hold the line.

## Decision
- **Frosted panels are 30% panel colour with a 3-pixel backdrop blur**, so shapes and faces in the
  photo come through.
- **Over a photo, the text colours are stronger:** in the dark theme `--ink` `#f1f3f5`, `--ink-2`
  `#dde2e6`, `--ink-3` `#ced5db`, `--overdue` `#ffc897`; in the light theme `#0f141a`, `#262e37`,
  `#323b46`, `#7a3a00`. Set on `html[data-bg="frost"]` only; without a photo the theme is unchanged.
  The hierarchy between them is smaller, so it rests more on size and weight.
- **Behind the panels only, the photo is shifted** through the backdrop filter, after the blur. In
  the dark theme it's **dimmed** (`brightness(level)`), keeping its own contrast at a lower light. In
  the light theme it's **lifted** toward white (`contrast(level)`, then the brightness that keeps white
  white), so its darks become greys. Between the panels the photo is untouched.
- **The level is worked out per photo** (`shiftFor` in `src/core/backdrop.ts`): the highest, in
  hundredths, at which every text colour holds 4.6:1 over every colour in the photo's measured range,
  through the shift and the panel. 4.6 rather than 4.5 leaves room for the browser's 8-bit blending.
  The range is each channel's lightest and darkest value over every pixel of the kept copy, since the
  blur is too small to count on. A photo shown from its link can't be read, so it's assumed to be
  anything, black to white. The check is exact for the range, not just its ends: the shift, the blend
  and luminance all rise with every channel, so the panel's luminance spans exactly the range between
  the two corners. Even for a photo that could be anything, the dark theme shows it at up to 44% of
  its brightness and the light theme lifts its blacks no further than about 64% grey.
- **Every piece of text on the app has a backing**, either a see-through panel or a solid surface.
  The top bar, the status line, the footer and the history filters get panels of their own in this
  style.
- **Checked three ways.** Property tests: for any photo range and any colour in it, every text colour
  holds AA through the shift and the panel; the colours, panel and 30% in the core match
  `style.css`, read from the file. An e2e check walks every visible text node and fails on any
  without a backing, and on any text on a see-through panel whose colour isn't one of the four. A
  second e2e test uploads the hardest photo for each theme (all white for dark, all black for light),
  reads the pixel a panel actually shows from a screenshot, and checks every text colour against it.
  It fails when the shift is switched off.

## Consequences
- The photo comes through the panels: in the dark theme clearly, in the light theme as a pale wash.
  Ryan's pets are recognisable behind the board in both.
- The quieter text is less quiet over a photo. If that reads flat, the levers are font weight and
  size, not colour.
- Promotion condition: if the light theme's wash is too pale, or a photo's darkest corner holds the
  dim further down than it looks like it should, the next step is measuring the range of only the
  part of the photo behind each panel. That depends on layout and would be redone on every resize and
  scroll. It would be a new ADR superseding this one.
