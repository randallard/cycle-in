# 2026-12-17 (8): History's filter fits a phone

Found by Ryan while reviewing T5 on his phone (UAT finding 21, with a screenshot): History's
**show** menu ran past the right edge of the screen. A `<select>` takes the width of its longest
option, and one of his categories is "Take Beatrice around the property", so "category: Take
Beatrice around the property" set its width; nothing in `.filters` stopped it.

**Fix** (branch `history-filter-fits`, worktree `../cycle-in-wt-filter`, from main while T5's PR
#117 waits on CI): `.filters label` and `.filters select` get `min-width: 0` and `max-width: 100%`,
and the select `flex: 0 1 auto` and `text-overflow: ellipsis`. The open list is the phone's own
picker, which already fits the screen.

**Checked locally:** types, lint, and 132 e2e, among them a new one in `phone-zoom.e2e.ts`: at
390 px with that long category, the menu ends inside the filters panel and the page doesn't scroll
sideways (it failed first: 405.5 px against 370).

**Quick starts:** none walk History's filters. **Next:** Ryan reviews on his phone; then queue
item 2, the focus page keeps today's done items.
