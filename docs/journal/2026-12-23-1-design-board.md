# 2026-12-23 (1): the design pass, the board

Measured on a made-up morning with nine things due, at 390 pixels wide: the first thing to do was at 565 pixels and is
now at 193, and the page went from 2,260 pixels tall to 1,408. ADR-0067 has the layout and ADR-0066 the time after a
Done.

- `src/ui/board.ts` has the parts that aren't rows: the top bar, the thin bar, Your time, and choosing a Done's time.
- **Done is on the right of every row.** It was on the left in the panels and on the right in the strip.
- **On a category's page, what's held, late or due soon is listed.** It was only on the board, so *Home*'s own page
  didn't show the dog that hadn't been fed.
- **Gone:** the planning box, and the footer's words about how the list is made.
- The first-run page says *Nothing on your list yet*, in place of *Nothing in rotation yet*.

## Found by the tests

- **Over a photo, More opened behind the page.** Each see-through panel is a layer of its own. The top bar is now in
  front, and a test checks that every choice in More can be tapped.
- **A redraw closed More,** such as a sync finishing. What's folded open now stays open.
