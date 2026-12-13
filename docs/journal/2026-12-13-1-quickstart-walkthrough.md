# 2026-12-13 (1): the QuickStart walkthrough (O1–O3)

Built on branch `c2-loop-step`, on top of C2 (still uncommitted, waiting on Ryan's try). The dev
server Ryan's phone uses runs from this checkout. The decision is
[ADR-0024](../adr/0024-the-quickstart-writes-only-what-the-add-form-and-c2-already-write.md).

## Why now
Ryan opened cycle-in on his phone to try C2's "loop this" and had no items: *"Ok now we're going to
have to switch tracks to the onboarding flow because i have no items"*. Epic O was accepted the day
before, and branching-video's O3b (`?v=` loop links) merged as #90 that evening.

## Done, test first
- `src/core/quickstart.ts`: the `walk` reducer, `plan`, `youtubeId` and `parseTime`.
- `src/core/quickstart.test.ts`: 11 tests, 6 of them properties over random answer sequences.
  - It can always be closed, and a finished walkthrough never moves.
  - Back keeps every answer and lands on the step before.
  - Every step it reaches has a valid answer that moves it on.
  - Every finished plan is accepted whole by `reduce`, items and loops alike.
  - Only the last-chosen branch adds anything.
  - Examples: the water habit, and a cello video whose `startLink` is the exact `?v=…&loop=1#part`
    link.
- `src/ui/quickstart.ts`: the screens. `src/ui/app.ts` wires them in: an empty, unseen cycle-in opens
  on the welcome, and **QuickStart** in the top bar and **Walk me through it** on the empty board
  reopen it. `CycleConfig.playerBase` is new.
- `e2e/quickstart.e2e.ts`: 4 tests. They cover the welcome and "I'll find my way" remembered, the
  water habit end to end, a skill with a video whose Start opens the loop link, and Back and Close.
  axe runs on three of the screens.
- The four existing e2e files set the seen flag, so they start from the board.

158 unit, 26 e2e (light and dark), and the walkthrough file was clean on 3 repeat runs. tsc, eslint,
the cast registry and docs hygiene pass.

## Ryan's first run: "Add these" did nothing
Ryan ran the water habit on his phone over the dev server (`http://100.107.98.89:5173`): *"at the
end when i click add these it doesn't do anything"*. Plain http on an address that isn't localhost
is not a secure context, and there `crypto.randomUUID` is undefined. Every write in the app minted
its ids with it, so the walkthrough's confirm threw before writing anything. The add form and
check-ins would have failed the same way. The e2e tests run on `127.0.0.1`, which counts as secure,
so they never saw it.

The fix is `src/shell/ids.ts` `newId()`. It uses `randomUUID` in a secure context, and builds a
version-4 UUID from `getRandomValues` (available everywhere) otherwise. All six call sites now use
it. A new e2e test runs the water habit with `isSecureContext` false and `randomUUID` removed. It
failed before the fix, with no "You're set up", and passes after. 160 unit, 28 e2e, and the
walkthrough file was clean on 3 repeat runs.

## The examples read as answers
Ryan, on the same run: the parts were *"filled … but only partly"*, and leaving them gave a "fill in
the blanks" refusal. The rows showed water examples as placeholders, which read as answers, and
every row was required. The fix:
- Examples now say "e.g." and are grey italic.
- A row left blank is skipped, and only the one-time task's single row is required.
- Submitting no parts at all says *"Name at least one part. The grey text is only an example."*
- A new e2e test covers this. 160 unit and 30 e2e pass.

Ryan's next idea is Haiku filling these in from a sentence (O4). It's recorded there; nothing is
built. His bigger idea, growing a concern like "staying limber" into researched tasks broken
into small parts and added one at a time, is a new story, B2a, accepted to follow O4.

## From the water habit to efforts: the stories reshaped
After his run, Ryan widened the walkthrough's idea over several messages (relayed from his other
session, his words copied by the server). In `docs/stories.md`:
- **The name.** *"Maybe an "effort""*, and for the prompt *"how does "work on" fit?"*. "Concern" is
  now "effort": something you work on, with research and tasks behind it. A skill is something you
  practise.
- **The research step.** *"Hang on we're skipping a step i had added but not mentioned this time - the
  research step"*. This is kiss-ai's TCSearch and its 2026-09-18 flow. It's now **Epic R**: R1 a
  research notebook, R2 publish on GitHub Pages (*"i want to utilize github pages"*), R3 where I left
  off, R4 review (*"see if there is room to fill in research or see if more recent research has been
  done"*), R5 a few free minutes (*"how should i spend this 5 minutes of free time"*).
- **Efforts as parents.** *"I wonder if efforts could be parents of skills though"*, and things should
  *"flow and breathe and become but always come back to how time is being spent"*. He asked how much
  that would change the core and whether there's a compromise (*"How much does b2 change the cure
  model"*). A full tree with ids would touch the core types, three events, reduce, rollup, select,
  the screens, bundles and ~34 test sites, and put existing data and sync at risk. **B2 is now the
  compromise:** categories stay names, and new events place a category under a parent, label it
  skill or effort, and alias a rename. Time adds up through parents. Older app versions skip the new
  kinds.
- **Publishing.** R2 uses D1's template repo (with a Pages build) and prefilled GitHub "new file"
  links, with download as the fallback. No token for now.
- **Community.** *"a discord group that has an indexed page of efforts people have started and
  shared"*: D6, a Pages index of repos with an agreed GitHub topic.
- Also: B2a now works from what was chosen in R1. O6 is the walkthrough's third choice (*"Is there
  an effort you'd like to start? Something to work on, like staying limber."*). O4 gains research
  jobs. Epic D is now effort repos.
- **Order:** B2 → R1 → R3 → R5 → O6 → D1 + R2 → B2a → R4 → D6. B2 and R2 each need an ADR before
  code. Ryan approved writing all of this in: *"Yes, write it all in"*.

## Not yet
- **Ryan's first real test:** the water habit through the walkthrough, on his phone.
- After that, C2's "loop this" can be tried on the walkthrough's own video item, or on an imported
  show.
- Then commit. C2 first (ADR-0023), then this (ADR-0024), merging `origin/main`, which has Epic O and
  P (#66–#68).
