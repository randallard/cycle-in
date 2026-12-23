# 2026-12-22 (13): the design pass, Add item and How often

Ryan: *"go through the stories with the design skill and chrome, making sure, one by one, that each is designed
well and looks good - I'm thinking of add item - that's not great - and the quick start isn't clear about skill and
task and category what's being entered"*. Two sessions share it: this one has Add item and the QuickStart, and
waed-7561 has History and the item's page.

## What was wrong with Add item

Nine fields of equal weight, in cycle-in's own words (*cadence*, *rotation*, *days before*), with a due date and its
lead time showing even for something weekly.

## What Ryan chose, from drawings

- **Plain questions:** *What is it? How often? What's it part of?* The word stays **category**, used only where a
  single word is needed.
- **Only what applies.** Days for weekly, a date for once, how many days ahead only once there's a date.
- **The entry takes shape as you type,** as it will be on the list.
- **For the QuickStart next:** what you do comes first, then how often, then what it's part of. The skill question goes.

## How it's built

- `src/ui/itemform.ts` has the questions once, for Add item, *Change how often…* (was Change cadence) and the video
  form. The choices are real radios and boxes drawn as buttons, so keys and screen readers work as usual.
- **The board says how often in the same words** (`oftenText`): *Every day at 8:15 AM*, *Saturday or Sunday*. The
  preview would otherwise promise something the list didn't show.
- Up to eight categories are offered to tap, the one you're in first. *Something else* opens a box to type one.
- What's hidden doesn't count: a date typed before changing to daily is left out.
- What's wrong is said on the form, by the button, not at the top of the page.
- Sub-category is under *More*, as *A group within the category*.
- On a wide window the preview sits beside the questions.
