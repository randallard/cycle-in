# ADR-0044: The e2e suite also runs as an Android phone (Pixel 7), with GPU compositing
- Status: Accepted
- Date: 2026-12-17
- Deciders: Ryan; accepted by Ryan
  2026-12-19

## Context
[ADR-0019](0019-accessibility-checks-with-axe.md) runs every e2e check twice, light and dark, in
desktop Chromium at 1280×720. Ryan walks the quick starts on an iPhone, but there every browser
is WebKit (Chrome and Firefox included), so a phone run there says nothing about Android Chrome,
which is Blink. Nothing checked the app at a phone's width, density and touch in Blink.

The first phone run found two real things and one false one:
- `public/backup-help.html`'s Apps Script block scrolls sideways at phone width and couldn't be
  reached by keyboard (axe `scrollable-region-focusable`).
- `e2e/background.e2e.ts` chose the allowed photo inks by project **name**, so any project not
  named `light` or `dark` silently checked against an empty list.
- Over an all-black photo, part of a frosted panel showed the bare photo (77,77,77: 30% white over
  black, with no backdrop filter). It happens at any device scale above 1 in headless Chromium's
  software compositor and goes away with GPU compositing on SwiftShader. Real phones always
  composite on the GPU.

## Decision
- A third Playwright project, `pixel`: `devices["Pixel 7"]` (412×915, scale 2.625, mobile, touch),
  light scheme, running the whole suite.
- It launches Chromium with `--enable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader`, so
  backdrop-filter renders as on a phone.
- Tests that depend on the theme read the project's `colorScheme`, never its name.

## Alternatives considered
- **Pixel in light and dark.** A fourth run for little: the palettes are already checked in both
  schemes at desktop size; what the phone adds is layout, density and touch.
- **Only the a11y and layout files on the phone.** Fewer minutes, but the full run is what found
  the backup-help page, which no one would have listed.
- **Accept 77,77,77 or skip the pixel test on the phone.** It would hide a real regression if one
  came, and the GPU flags make it pass honestly.
- **A real Android device or a cloud device service.** Still needed for the share sheet, file
  pickers and GitHub links opening the GitHub app; not something CI can run for free.

## Consequences
- The e2e job runs 177 tests instead of 118, about half again as long (locally 2.5 min).
- SwiftShader is a software GPU in the Chromium build already downloaded; nothing new to install.
- What it can't show: Android's share sheet, file pickers, downloads, and app links. Those stay
  manual.
