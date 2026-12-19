# 2026-12-19 (3): posts from History, and a history on each focus page

Talking about W10, Ryan raised something sooner: a post from anything just logged, from History's
gear, and the same history on each focus page. Built as W12 and T8 on `posts-from-history` (worktree
`../cycle-in-wt-filter`, stacked on `e2e-pixel-profile`, #130).

- The publish form used to belong to an item's page. It now shows on whichever page it was opened
  from (`PublishUi.place`), so writing from History stays on History.
- A re-render used to drop what was typed in the form. On History that's easy to set off (the
  filters), so `render()` now keeps the form's fields first, matched by the form's own key and each
  photo's own URL.
- The focus page reuses History's model and table, given the set of categories to show.
- Time logged on a category has no item, and a post needs one: ADR-0049, Proposed.

Leaving the page still loses an unfinished post. That's W10, next, and this makes it matter more.

## Ryan's first try, on the phone

- **"Clicking it in a row doesn't bring up the form"** (finding 34), with a screenshot of the item's
  page. It opens in Chromium with touch, from both lists. The button was 17 px tall in a row that
  itself opens the item, so the tap most likely missed; not confirmed on an iPhone. Now the whole row
  chooses while choosing, and the button is 44 px tall.
- **Today's balance** (finding 35): a category's name, or its part of the bar, opens its focus page.
- No history on an item's page: its own logged time and visits are there, and Ryan's fine with that.

## Second try

The first fix guessed wrong. Ryan: *"I don't like the bigger button - same thing happened as last time -
the button highlights and goes away and no form is visible"*. So the tap worked, and the form was out
of sight: it opened above the list and relied on `scrollIntoView`, which Chromium honours. With his
backup loaded here it did come into view, so his iPhone not scrolling is the likely cause, not a
confirmed one (Playwright's WebKit needs libraries this machine doesn't have).

- The form opens under the row it's about. The other rows' buttons are hidden but keep their space,
  and the chart's height is held while it's drawn, so the form lands where the tap was.
- The e2e for it turns off scripted scrolling first. The button is small again.

Ryan, on his iPhone: the form shows under its row now. Its title puts the name in quotes: Publish “Practice”.

## An unfinished post was lost on switching apps (finding 37, W13)

Ryan previewed a post, changed apps, and came back to a reloaded page without it. The post was only
in memory, and publishing means going to GitHub and back, so it's built now rather than with W10
(ADR-0050, Proposed). Kept on each input, not only when the page is hidden, since a phone needn't say
so first. The preview is rebuilt from the same folder and date, so "I've committed it" records the
post that's really on GitHub. A second tab leaves the first one's post alone.

Ryan, the same day, after trying it on their iPhone: it works. ADR-0044, ADR-0049 and ADR-0050 are
accepted.
