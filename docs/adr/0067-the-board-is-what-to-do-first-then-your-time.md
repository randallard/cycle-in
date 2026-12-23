# ADR-0067: The board is what to do first, then your time
- Status: Accepted
- Date: 2026-12-23
- Deciders: Ryan (layout A, "Grouped by category", and "A thin bar at the top", from drawings, 2026-12-23); drafted by
  Claude; accepted by Ryan 2026-12-23

## Context
The board was laid out as a *balance board*, Ryan's pick from prototypes on 2026-07-10: the day's balance on top, then
what's pinned or late, then a panel for each category with its times. With nine things due on an ordinary morning, the
first thing to do started two thirds of the way down a phone screen, the page was 2,260 pixels tall, and each
category's time for the day, week and month was on it twice.

## Decision
**What to do comes first. How the day is going is a thin bar above it, and your time in full is below.**
From the top:

- **The day**, and the thin bar: one part for each top-level category with time today. It leads to *Your time*.
- **What comes first:** what's late, then what's due soon or held (ADR-0027's order otherwise).
- **Today,** grouped by top-level category. An item in a category under it says which.
- **Later,** one line for what has a time still to come. Opened, each can be done early.
- **Your time,** by category, for today, the week or the month. Beside the list on a wide window.

- **History, Add and More** are at the top. More has everything else.
- **The first ten things due are listed,** as before, and *6 more are due* leads to the rest. It used to leave them out
  without saying.
- *Log time…* on a category itself is on the category's page only.

## Alternatives considered
- **One list, with a dot for each category:** shorter, but it's harder to see what's been left.
- **The old layout with the repeats taken out:** the balance still comes before anything to do.

## Consequences
- The balance no longer says when a category has had none by colouring it. *None yet* says it, below.
- The selection still favours categories with less time today, which now shows only in which ten come first.
- A category with nothing due isn't on the list. It's in Your time.
