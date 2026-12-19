# 2026-12-17 (1): an Android phone in the e2e suite

Ryan is walking the quick starts on production, on his iPhone, and wanted it to feel like
Android Chrome. On iOS every browser is WebKit, so Chrome there gives Android's menus and
long-press but not its engine. To check Android's engine here, the e2e suite gains a `pixel`
project (Playwright's Pixel 7) ([ADR-0044](../adr/0044-e2e-also-runs-as-an-android-phone.md), Proposed).

**What the first phone run found** (56 of 59 passed):
- **Real:** the backup help page's Apps Script `<pre>` scrolls sideways at phone width, so axe
  wants it focusable. It's now `tabindex="0" role="region" aria-label="The Apps Script to copy"`.
- **Test bug:** `background.e2e.ts` looked up allowed inks by project name, so `pixel` got an empty
  list and failed on every bit of text. Now a `scheme()` helper reads the project's `colorScheme`.
- **Test browser, not app:** with that fixed, the hardest-photo test read 77,77,77 under a light
  panel over black, which is the bare photo through 30% white with no backdrop filter. A screenshot showed the
  top of the What next? card dark with dark text. Varying settings: fine at device scale 1;
  77,77,77 at 2, 2.625 and 3 whatever the viewport, mobile or touch; fine at 2.625 with
  `--enable-gpu --use-angle=swiftshader`. Headless software compositing drops the filter at high
  density. Real phones composite on the GPU, so the pixel project launches with those flags.

**Checked locally:** lint, types, the full e2e suite 177 of 177 (light, dark, pixel).

**Still manual on a real Android phone:** the share sheet for backups, the file picker for Import
bundle…, where downloads land, and whether github.com links open in the GitHub app (which can't
take cycle-in's prefilled-file links).

**Also today:** the GitHub iOS app can create a repo from a template since May 2026, so the site's
template step could mention it. Every other GitHub step needs the website (Pages settings, the
variable, and the prefilled-file links for site.yaml and posts). A line telling people to long-press
and open in the browser if the app takes a link is worth adding once Ryan's phone run shows where
it happens.
