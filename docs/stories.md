# Stories

User stories for work that hasn't been built yet, grouped into epics. Each story has acceptance
criteria (the checks that say it's done). A story is **Proposed** until Ryan confirms it, then **Accepted**. Once
confirmed, a story is built on its own branch, and its status here changes to the PR that built
it. Decisions made along the way still go in [`adr/`](adr/README.md). This file is the list of
what's wanted.

## Words used here
These are pinned first, because two stories depend on "check-in" meaning more than it does in the
code today. When they're built, these definitions go into the user guide.

- **time-option**: a thing to spend time on, which cycle-in suggests by cadence (the code calls
  it an item).
- **step**: one part of an imported branching-video show (a node), which a time-option walks
  through in order.
- **visit**: opening or starting a time-option. cycle-in records the time of every visit itself,
  and the time range when it can tell when the visit ended.
- **check-in**: what a visit leaves in the history. It's a link, a note, both, or nothing but the
  visit's own time. In today's code it's a `time-logged` entry with a required link (`ui/app.ts`
  `checkinForm`).
- **loop**: playing one step of a show again and again until stopped.

## Epic C: practise a section of a show on a loop (cello)
Ryan, 2026-11-21: *"I'm practicing cello and I have a video that is the accompaniment and I want to
be able to play"* one section of it continuously, from a cycle-in task, *"each day I can attach a
link to a progress video"*, *"alternatively just add a note instead of a link"*, and *"the timestamp
or range should be collected by default for every possible task"*.

### C1. Loop one step of a show (branching-video): Done 2026-12-04, branching-video #78 (its ADR-0039)
*As a cello learner, I want to loop one section of my accompaniment so I can practise it without
interruption.*
- Opening `player.html?config=…&loop=1#<nodeId>` plays that step from its start. When the step's
  segment ends, playback seeks back to the step's start instead of offering choices or routing on.
- The player shows that loop mode is on, and has a control to turn it off. Off means normal
  routing from the current step.
- In loop mode a segment end never changes the current step. That's a property test over the
  `playback.ts` reducer, including YouTube's spurious ENDED events (`endIsReal`).
- Without `loop=1`, nothing about today's playback changes. The existing e2e tests pass unchanged.

### C2. A looping step as a cycle-in task: Accepted 2026-11-22
*As a cello learner, I want a cycle-in time-option that opens my accompaniment section already
looping, so practice starts in one tap.*
- When importing a show, or on an imported time-option, a step can be marked "practise on a loop".
- Starting that time-option opens the C1 link for that step (`loop=1`) in a new tab.
- The time-option shows which step it loops. Changing the step is an event in the log, like other
  edits, not a rewrite.

### C3. Every visit records its time: Done 2026-12-04, #53 ([ADR-0022](adr/0022-a-visit-is-derived-from-the-events-already-logged.md))
*As anyone cycling skills, I want each visit's time recorded without my doing anything, so my
history shows when I practised even when I didn't write anything down.*
- Starting or opening any time-option, imported or not, records the visit's time automatically.
- When the visit has an end the app can see (done, logged, or the next visit), the history shows
  the time range. Otherwise it shows the start time.
- Nothing about recording a visit asks a question or blocks the flow.
- It's stored as events, so it syncs and merges like everything else (union by event id).

### C4. A check-in's link is optional: Done 2026-12-04, #55
*As a cello learner, I want to check in with a link to a progress video, a note, both, or nothing,
so writing something down is never the barrier.*
- The check-in form submits with any combination: link only, note only, both, or neither. Neither
  records a bare check-in, which is the visit's time.
- A link, when given, is still limited to `http`/`https` (today's `safeHref` rule). Any video
  service works.
- Existing check-ins with links read and display as before.

### C5. History shows each check-in as what it is: Accepted 2026-11-22
*As a cello learner looking back, I want each check-in shown as its link, its note, or just its
time, so the history reads at a glance.*
- A check-in with a link shows the link. One with a note shows the note. One with both shows both.
  One with neither shows its time, or time range, alone.
- Check-ins on a looping step (C2) group under that step, as branching-video check-ins already do
  (ADR-0004).

**Order:** words above → C3 → C4 → C5 → C1 → C2. C3 changes what every time-option records, so
it goes first. C1 is in branching-video and can be built in parallel.

## Epic B: a backlog, concerns and due dates
Ryan, 2026-11-22: *"do I have a place to store skills I want to start - like a backlog? Also maybe
concerns I want to put time into - also items I need to remember with a deadline"*. Until these are
built, the list lives in `~/Development/work/personal-backlog/` (its ADR-0001). These stories move it
here.

### B1. A "not started" stage for skills: Accepted 2026-11-22
*As someone noticing new skills, I want to capture a skill I might start without it entering
rotation, so I can research it and decide later.*
- A time-option can be added as **not started**: it's never on the board, and it has no cadence yet.
- It can carry notes and links from research.
- **Start cycling** gives it a cadence and puts it into rotation. It's an event, so the history shows
  when it was decided.
- The not-started list is its own view, separate from archived items.

### B2. Concerns as goals: Accepted 2026-11-22
*As Ryan, I want to keep concerns as goals that lead to research, shows and repos, and see which of my
time-options serve each one, so I can tell whether a concern is being covered.*
- Ryan's first concern (2026-11-22): *"stay on top of things that go wrong by getting older and can
  be prevented with tasks"*.
- **What a concern is** (Ryan, 2026-11-22: *"concerns are like goals and lead to research that leads
  to branching videos or repos and repos contain docs, tasks and branching videos that link to and
  from cycle-in"*):
  - **A concern is a goal.** It isn't a task to tick off. It leads to **research**.
  - Research produces **branching-video shows** or **repos**. A repo holds docs, tasks and shows.
  - Those **link both ways with cycle-in**: a concern's research, shows and repos link from it, and
    the time-options they produce link back to the concern.
- Acceptance:
  - A concern can be added with a name and a description, and it's never on the board itself.
  - A concern can hold links to its research, shows and repos (any `http`/`https` URL, as check-in
    links are limited today).
  - A time-option, imported or not, can name the concern it serves. The concern's view lists those
    time-options, and the time spent on them in a chosen period.
  - A concern with no time-options linked, or with none visited in a chosen period, is marked so. That
    answers "am I covering this?"
  - It's all stored as events (`concern-added`, a link to a concern, and so on), so it syncs and
    merges like everything else.
  - **Linking back from a repo or show** (a repo doc or a show pointing at its concern in cycle-in)
    needs a stable concern id in a URL. That URL contract is part of this story. The link always
    points at **the reader's own cycle-in**, with a reference to the original where there is one
    (Ryan, 2026-11-22: *"the linking between repos would only be to their own user's cycle-in web,
    with maybe a reference to the original"*). Making other repos *use* it is Epic D.

### B3. Due dates on one-off time-options: Accepted 2026-11-22
*As someone with things that must happen by a date, I want a one-off time-option to have a due date,
so it rises to the top as the date nears and stands out once it's overdue.*
- A one-off time-option takes an optional due date.
- The board orders due items by date, ahead of cadence suggestions as the date nears. An overdue
  item is marked as overdue, the way a passed time-of-day shows orange today.
- Done clears it, as one-off items clear today.

### B4. A reminder for due items: Accepted 2026-11-22 (after ADR-0005's reminders)
*As someone who forgets, I want my phone to remind me when a due item is close.*
- It uses the reminder mechanism ADR-0005 plans for interval cadences. Nothing separate is built
  for due dates.
- **Open question:** a static site can only remind while it's open (ADR-0005's foreground reminders).
  Is that enough, or does this need a push service?

### B5. Bring the personal-backlog list over: Accepted 2026-11-22
*As Ryan, I want the items captured in `work/personal-backlog` moved into cycle-in once B1 and B3
exist.*
- Each skill becomes a not-started time-option (B1), and each deadline a one-off with its due date
  (B3). That's done through the existing import, which merges events, or by hand.
- Each item moved is struck in `personal-backlog/PROGRESS.md` with a pointer here.

## Epic D: concern repos people can read, fork and take on as their own
Ryan, 2026-11-22: *"I do want doc repos to contain tasks and shows … the story is for people to be able
to take a look or for me to review the docs I have on a concern or goal and see tasks and branching
videos I have from that repo, then be able to, as a different user, fork it and take it on as my own,
incorporating the tasks into my cycle-in"*. And: *"maybe that means it should be a template, and there
should be an easy way to copy tasks, goals, and whatnot from other people's shared repos"*.

A **concern repo** holds one concern's (or goal's) research docs, its tasks, and its branching-video
shows (B2's "repos contain docs, tasks and branching videos").

**The one design point these stories share:** what a concern repo shares is a **recipe**, the concern
plus its task seeds (name, category, cadence, show links), *not* a cycle-in event bundle. A bundle
(`core/bundle.ts`) carries its owner's whole history, and importing it unions someone else's event
ids into your log. Adopting a recipe instead mints new ids in *your* cycle-in and records where each
piece came from.

### D1. A template for concern repos: Accepted 2026-11-22
*As someone starting on a concern, I want a template repo that already has a place for docs, a task
recipe and shows, so mine is shareable from the start.*
- A GitHub template repo: `docs/` (the research), a recipe file (concern plus task seeds, versioned
  like the bundle format: `format`, `version`), and a `shows/` directory of branching-video
  `config.json` files.
- The recipe validates in CI against cycle-in's seed rules (cadence kinds, categories), so a broken
  recipe can't be merged.
- It holds docs, a recipe and shows, and never progress: no export bundles, no logs (D5's rule).
- One setting says *whose* cycle-in it links to (D4). A fresh copy has none set, so its links offer
  to use the reader's own.

### D2. Read a concern repo: Accepted 2026-11-22
*As Ryan reviewing a concern, or anyone looking at it, I want its docs, tasks and shows on one page.*
- The repo publishes a page (GitHub Pages) that shows the docs and lists the recipe's tasks, each
  with its cadence and category, and the shows, each with a **play** link.
- Each task and show has an **add to my cycle-in** link (D3).

### D3. Take a concern on as my own: Accepted 2026-11-22
*As a different user, I want to fork someone's concern repo, or just copy from it, and bring its
concern and tasks into my cycle-in.*
- From a concern repo's page, or a recipe URL pasted into cycle-in, cycle-in shows what will be
  added: the concern, each task, each show. Then it adds the ones I pick.
- Everything added gets **new ids in my log**. The concern records its source (the recipe URL, and
  the original repo when the source is a fork).
- Adding the same recipe again doesn't duplicate anything. It offers only what's new or changed.
- No one else's history comes with it. Only recipe content is added.
- It works the same whether I forked the repo or only read it.

### D4. Links go to the reader's own cycle-in: Accepted 2026-11-22
*As a forker, I want my copy's links to go to my cycle-in, with credit to where it came from.*
- A concern repo's links (B2's link back, D2's "add to my cycle-in") point at the cycle-in URL set in
  that repo's setting (D1). With none set, they ask the reader for theirs.
- A fork keeps an "originally from <repo>" reference, and never links into the original owner's
  cycle-in.

### D5. Forking cycle-in starts clean: Accepted 2026-11-22
*As a new user, I want my own cycle-in by forking Ryan's, starting with none of his progress, and still
able to pull his later fixes.*

Ryan, 2026-11-22: *"keep fork as an option too - I think the fork should be the default - maybe we
don't need the template option … we do need a way for users to fork without the other user's
progress"*. Fork is the route, and a template isn't needed. That's because **progress is never in
the repo**: it lives in each user's browser (IndexedDB, `shell/storage.ts`), and a fork's Pages site
is its own origin (`<user>.github.io`), so its storage is separate even on the same device. The only
personal choices in the repo are the defaults in `core/config.ts`.

- `docs/SETUP.md` starts from **Fork**, and says how to pull upstream fixes later (GitHub's "Sync
  fork"). Its Node and pnpm versions match the repo (today it says 22.13 and 11.5.3, where the repo
  needs 26 and 12).
- A fork deploys to its own Pages, and changes only `core/config.ts` and the steps `SETUP.md` lists.
  It opens empty.
- **CI keeps progress out of the repo:** a committed file in the export format
  (`"format": "cycle-in-events"`) fails the build, apart from test fixtures under `src/`.
- The same rule holds for concern repos (D1): they hold docs, recipes and shows, and **never
  progress**. A fork of a concern repo brings the owner's research and tasks, not their history.

**Order:** D5 can go any time, since it's mostly docs and one CI check. D1 → D2 → D3 → D4 come after B2 (concerns
exist in cycle-in) and B1 (not-started tasks).

## Epic O: a QuickStart for someone new
Ryan, 2026-12-12, opening cycle-in on his phone for the first time: *"I just want a smooth
QuickStart like - welcome to cycle-in - do you already know what you're doing [or] want a
QuickStart walkthrough?"*, then *"got a skill you'd like to build?"*, *"I'm working on cello"*,
*"do you have a video or a task you want to keep up on?"*, *"i have a video of the song im working
on"*, and it *"could help me get the video set up and the cycle-in item going all the way through"*.

Today a new user gets one panel with three buttons (`ui/app.ts` `firstRun`): Add an item, Import a
video and Import bundle. On a phone, both imports open a file picker for files a new user doesn't have.

**Order:** O1 → O2 → O3, with O3b in branching-video, is the scripted walkthrough, and it works with
no network and no AI. O4 (Haiku) comes later over the same steps, and O5 (a full show) is parked.

### O1. A welcome that offers help or gets out of the way: Accepted 2026-12-12
*As someone opening cycle-in for the first time, I want to be asked whether I'd like help, so I'm
walked through it or left alone, as I choose.*
- An empty cycle-in opens on **"Welcome to cycle-in. Want help getting started?"** with **Walk me
  through it** and **I'll find my way**.
- *I'll find my way* shows today's first-run panel. Either answer is remembered, and the
  walkthrough can be reopened from the menu.
- The walkthrough is one pure reducer (question, answers so far, next question), with property
  tests: every path ends at a finished time-option or at a clean exit, and going back never loses an
  answer.

### O2. "Got a skill you'd like to build?": Accepted 2026-12-12
*As someone new, I want to name what I'm working on in my own words, and have it become my first
time-option.*
- The walkthrough asks **"Got a skill you'd like to build?"**. The answer ("cello") becomes the
  time-option's name and a new category, both of which can be changed.
- It asks how often: **"How often do you want to come back to it?"**, with the cadence choices the
  add form already has, and a suggested default.
- The time-option is written through the same events the add form writes. Nothing new goes in the log.

### O3. "A video or a task to keep up with?": Accepted 2026-12-12
*As someone new, I want to say what I want to keep up with, a habit or a piece of music, and be
taken all the way to a time-option I can start.*

The walkthrough asks **"Is there a video or a task you want to keep up with?"** The answers are **A
task**, **A video** and **Not yet**.

**A task.** Ryan's example: *"im trying to remember to set a glass of water out each night and drink
it first thing in the morning"*.
- **"What's the task?"** → "Set out a glass of water at night, drink it in the morning."
- **"Does it happen at one time of day, or is it in parts?"** The answers are **One time** and
  **In parts**. *In parts* asks for each part and its time, and each part becomes a daily timed
  time-option ("Set out a glass of water", 21:00, and "Drink the glass of water", 07:00), both in
  one category named after the task.
- **"How often?"** Every day is suggested. The choices are the add form's cadences, and a timed part
  is daily (cadence's `atTime`, daily only).
- It ends on the time-options with one line saying when each shows up as due. **It also says
  plainly that cycle-in doesn't send reminders yet (B4)**: it shows the task as due when it's opened.
- **The first real test is Ryan's water habit** (Ryan, 2026-12-12: *"Save the water habit as my first
  test"*). It isn't added by hand beforehand. O3 is done when Ryan runs the walkthrough on his phone
  and it ends with those two timed time-options.

**A video.**
- **"Paste the YouTube link."** → **"Which part do you want to practise?"** with a start and end
  time, or **The whole thing**.
- The time-option's Start opens branching-video's player on that part, looping (O3b). There's no
  show, no file and no repo, so it works on a phone.
- A branching-video **player link** for a published show also works here. It imports the show from
  its `?config=` URL with no file picker, and keeps the link, so C2's "loop this" doesn't ask again.

### O3b. Loop part of a video straight from its link (branching-video): Accepted 2026-12-12
*As a learner with only a YouTube link, I want branching-video's player to loop one part of it,
so I don't have to build a show first.*
- `player.html?v=<videoId>&start=<s>&end=<e>&loop=1` plays that range on a loop, through the same
  `playback.ts` reducer and loop mode as C1. The player builds a one-step show in memory, and no
  file is fetched.
- With no `start` or `end`, the whole video loops. A bad id or range says so, as a missing config
  does now.
- `?config=` keeps its same-origin rule. `v` is a YouTube id and never a URL, so the player still
  fetches only its own files.

### O5. Turn a looped video into a show: Parked 2026-12-12
Ryan, 2026-12-12, on O3b: *"Loop now is a great option to have - might be able to do without the
full show and might have to option to use a part of full show?"*
- **Looping a part of a full show is C2** ("loop this" on an imported step). It's built and waits
  on Ryan's try. The walkthrough's video path takes a show's player link for that (O3).
- Making a show from a looped video waits until looping alone isn't enough. If it comes back, the
  open question comes with it: a show's link only plays anywhere once the show is committed to
  branching-video's `public/live/`.

### O4. A helper that understands plain answers (Haiku): Proposed 2026-12-12, after O1–O3
*As someone new, I want to answer in a sentence ("I'm learning cello and have a backing track on
YouTube") and have the walkthrough fill in its steps for me.*
- **Opt-in, with a full path without it:** the scripted walkthrough (O1–O3) is the experience for
  anyone who says no, or when the helper can't be reached. This is the-lot's ADR-0006 pattern.
- A free-text answer goes to Claude Haiku, which returns the walkthrough's own answers through a
  forced tool call. The user confirms them before anything is written, and the helper writes no
  events itself.
- It can look up cycle-in's own docs (words, how loops work, moving between devices) to answer a
  question mid-walkthrough. This is the-lot's `docs/plans/npc-documentation-lookup.md` plan: a
  keyword index over markdown, not embeddings.
- cycle-in's Pages site has no server, so this needs a key-holding proxy hosted somewhere else. That
  is an ADR before any code, because it is cycle-in's first network dependency and its first data
  sent off the device.

## Epic P: work through a piece over weeks, section by section (cello)
Ryan, 2026-12-13: *"a flow where i find a video i want to start either in an existing skill or a new
skill and i can start a branching video for it and go back and forth as i progress through the
video over time set sections of the video until i come to one i want to work on for a while as a
loop then save it as i work on the section for a few days then update it with a new looping section
to work on for a while"*, with cycle-in *"helping remind me to go back and play the first section
through the second or next sections every once in a while"*. And *"the cello songs there's a whole
playlist to work through all would be the same skill but separate branching videos"*.

**The shape:** a **piece** is one video, held by a time-option under a skill. A skill can have many
pieces, such as one per song in a playlist. A piece has **sections**, marked a few at a time as you
get to them. One section is the **current loop**. The others are done or not yet reached.

**The design point these stories share:** sections live in **cycle-in's log**, as events. Every link
is a branching-video `?v=` link (O3b, branching-video ADR-0042), so nothing needs publishing.
- A **loop** is `?v=<id>&start=<s>&end=<e>&loop=1`.
- A **play-through** is the same link from the first section's start (not 0:00) to the current section's end,
  without `loop`.
- branching-video's Studio, which already scrubs and marks times, is the comfortable place to
  *mark* a section. Its time can also be typed in cycle-in.

*Open:* how a mark made in Studio comes back to cycle-in. On Pages both apps are on one origin
(`randallard.github.io`), so a handoff through the browser's storage is possible, like Studio's
own `?config=transfer`. On the dev servers they are on two ports, so it isn't.

### P1. A piece: a video under a skill: Proposed 2026-12-13
- From a skill, new or existing, **Add a piece** takes a YouTube link. The time-option holds the
  video id. Several pieces under one skill each keep their own sections and history.
- It's the video path of the QuickStart (O3) when the user says they're working through a piece.

### P2. Mark sections as you go: Proposed 2026-12-13
- On a piece, **Mark the next section** adds a section after the last one. Its times are typed, or
  marked in branching-video's Studio (the open question above).
- Sections are events (`section-marked`, `section-changed`), so earlier ones stay in the history.

### P3. One section on a loop for a while, then the next: Proposed 2026-12-13
- One section is the current loop, and the time-option's **Start** opens it looping.
- **Move on to the next section** makes the next one current, and marks one if there isn't one. The
  days spent on each section show in the history.

### P4. Play it through now and then: Proposed 2026-12-13
- Every so often, cycle-in suggests a **play-through** instead of the loop: from the start of the
  **first section** to the end of the current section, played once. The first section is the first
  one marked, not 0:00, so a tutorial's intro is left out (Ryan, 2026-12-13: *"not necessarily from
  0:00 though since some tutorials will have intro sections"*). How often follows the cadence rules, and it
  needs a rule of its own (an ADR) when built.
- A play-through is a visit like any other (C3), so it shows in the history.

### P5. Practice speed per section, later: Proposed 2026-12-13
Ryan, 2026-12-13: *"sometimes sections will need to be played slower for a while then previous
sections set back to the new sections speed for that playthrough but say for a song that has ten
sections and im up to seven is want to maybe be speeding up the playthrough of 1-6 while taking 1-7
slower and then cycle up that way"*.
- Each section has its own **practice speed**, which starts slow and goes up as it's learned. A
  speed change is an event, so the history shows the climb.
- A loop plays at its section's speed.
- A play-through plays at the **slowest speed among the sections it covers**, so the earlier sections
  drop back to the new one's speed. On section 7 of 10, cycle-in alternates between two kinds:
  - **1–6 at their own, faster speed**, to push them up;
  - **1–7 at section 7's slower speed**, to join the new section on.

  As section 7 speeds up, so does the 1–7 play-through.
- It needs branching-video's `?v=` link to take a speed (`&rate=0.75`, YouTube's
  `setPlaybackRate`, limited to the rates `getAvailablePlaybackRates` lists, typically 0.25 to 2 in quarter steps). That would be a small
  story there, like O3b.
- **cycle-in suggests the next speed step** after a few good days at the current one (Ryan,
  2026-12-13: *"Suggest the next step"*). The suggestion is offered, never applied by itself: taking
  it is the event. What counts as "a few good days" (how many visits, and whether a visit's note
  can mark it rough) is a rule of its own, an ADR when P5 is built.

**Order:** after the QuickStart (O1–O3). P1 → P3 give a piece with one looping section at a time.
P2's Studio handoff and P4's play-through rule each need a decision when they're reached. P5
(speed) comes after P4.
