# ADR-0024: The QuickStart writes only what the add form and C2 already write
- Status: Superseded by [ADR-0041](0041-the-quickstart-writes-only-events-another-screen-already-writes.md)
- Date: 2026-12-13
- Deciders: Ryan (Epic O, accepted 2026-12-12; "switch tracks to the onboarding flow"); built by Claude

## Context
Ryan opened cycle-in on his phone with nothing in it. To try anything he'd have to add items by hand,
or import files a phone doesn't have. Epic O ([stories](../stories.md)) asks for a walkthrough. It
asks for a skill, then a task or a video, and ends on items ready to start. Its first real test is
his water habit: set out a glass at 21:00, drink it at 07:00.

## Decision
- **Where the walkthrough is lives in one reducer,** `core/quickstart.ts`: `walk(walk, action)`. That
  covers the step, the answers so far and the steps behind. An answer that isn't valid for its step
  changes nothing. Back keeps every answer. Close works from anywhere, and a finished walkthrough
  ignores everything.
- **What it adds is a pure function,** `plan(answers, playerBase, newId)`. It returns the same
  `item-added` seeds the add form writes and the same `loop-step-set` C2 writes (ADR-0023). It adds
  **no new event kinds**. Nothing is written until the review screen's **Add these**.
  - A skill is one item, named after the skill, in a category of the same name.
  - A task is one item per part, all in a category named after the task. Each part has a
    time-of-day only when the task is daily, as `Cadence.atTime` requires.
  - A video is a one-step show (step `part`) on the skill's item. It loops through C2, with
    branching-video's `?v=` link (its ADR-0042) as the player link. No file, no import and no
    publishing.
  - Only the branch last chosen at "video or task?" counts, so an answer from a branch that was
    backed out of adds nothing.
- **branching-video's player page is configuration,** `CycleConfig.playerBase`, so a fork that hosts
  its own branching-video points cycle-in at it.
- **"Seen" is a preference of the browser, not a fact for the log.** An empty cycle-in opens on the
  welcome until the walkthrough is finished or put away once. That is recorded in `localStorage`
  (`cycle-in.quickstart-seen`), not as an event, because a bundle imported on another device
  shouldn't carry "this browser has seen the welcome". It can be reopened from **QuickStart** in
  the top bar, or from **Walk me through it** on the empty board.

## Alternatives considered
- **New events for the walkthrough's answers.** These would keep a record of the answers, but
  every reader of the log would have to learn them, and the answers are just the items they make.
- **Write each answer as it's given.** Backing out would then need retractions, and a half-finished
  walkthrough would leave half an item.
- **A separate video item kind.** C2's loop already opens a step on a loop, so a one-step show
  reuses it whole.

## Consequences
- The walkthrough can be tested without the DOM: properties over random sequences of answers, and
  "any finished plan is accepted whole by the reducer".
- Existing e2e tests set the seen flag first, so they start from the board as before.
- O4 (a Haiku helper) would fill the same answers, and `plan` stays the one place that turns
  answers into events.
