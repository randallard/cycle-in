# 2026-12-18 (4): the white screen before a background photo

Ryan added a few background photos and now sees *"a bright white screen"* when he comes back and the
photo switches. UAT finding 32, written up as story M6 (Proposed). No code yet.

**What the code says** (not reproduced on a phone): `index.html` sets no colour, and `main.ts` awaits
`startBackdrop`, which reads every stored photo, before `startApp` draws anything. When the phone has
dropped the page, coming back is a full load: white until the styles arrive, then nothing but the
ground and the photo until the board is drawn. On the dev-server preview the styles come through
JavaScript, so the white lasts longer there.

**Recommended to Ryan:** the ground colour in the page itself, the board before the photo, and the photo
faded in once decoded, as one change on its own branch, tried from a production-style build. A blurred
first copy, or changing photos less often, only if he wants them. He's thinking it over.

**Also today:** T7 merged as #124 and O14 as #125. `o14-under-what` (findings 28 to 31) is built,
checked and uncommitted, waiting for him to try it.

**Later:** Ryan on `o14-under-what`: *"Uke and balance look good"*, and the focus link on a category's
own focus page is confusing (finding 33). It's gone from that page; "← all categories" leads back.

He passed all of it on the preview, so it goes to its PR with auto-merge.

**Next:** his choice on M6; then W10.
