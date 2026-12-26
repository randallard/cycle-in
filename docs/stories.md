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

## Epic M: what moves me, a photo behind the app
Ryan, 2026-12-13, **top priority**: *"I want a store of images for "what moves me" - these are for
the background of the cycle-in app"*, and *"the priority is still being able to see the app but
incorporate motivating or feel good images"*. The prototype is `prototypes/d-backgrounds.html`
(five styles over the real home screen; Ryan's photos sit beside it in `prototypes/_bg/`, which git
ignores through `.git/info/exclude` and never commits). From it Ryan chose **frosted panels** and
**window**, per device.

**Where the photos live.** In the browser's IndexedDB, next to the event log, not in the repo: the
repo is public, and so is anything in it. IndexedDB holds hundreds of megabytes (localStorage's
5 MB limit doesn't apply), and a phone photo resized to 2000 pixels on its long side is about
250 KB. Photos stay on the device they were added on until M4 or M5 carries them across. The ADR
for M1 records this.

**Order:** M1 → M2 → M3 → M4, before R1. M5 waits on a decision.

### M1. A photo behind the app, styled per device: Done 2026-12-13, #89 ([ADR-0031](adr/0031-photos-live-in-their-own-indexeddb-database.md), [ADR-0032](adr/0032-frosted-panels-are-as-clear-as-the-photo-allows-at-aa.md), both Proposed)
*As someone who wants the app to lift my mood, I want one of my own photos behind it, while
everything on it stays easy to read.*
- **Add a photo by upload or by link.** Ryan, 2026-12-13: *"adding photos can be an upload or just
  a photo link like the Discord photo links or Instagram or just a web URL"*.
  - **Upload:** from a phone's gallery or a computer's files.
  - **Link:** paste any web address of an image. cycle-in fetches it and **keeps its own copy**, so
    it still shows offline and after the link stops working. This needs the image's host to let
    other sites read it (CORS). Discord's image links do (checked 2026-12-13:
    `access-control-allow-origin: *`), and they **expire about a day after they're copied** (the
    `ex=` in the link), so keeping a copy is what makes them usable at all.
  - **A host that won't share** (no CORS): the photo can still show straight from its link, but it
    can't be resized or kept, and cycle-in says it may stop working, with "save it and upload" as
    the way to keep it.
  - **A page rather than an image** (an Instagram post, a Google Photos share): those links point at
    a page, and the page won't let another site read it, so cycle-in says so and suggests saving the
    photo from the app and uploading it. Confirm both hosts' behaviour when building.
  - Either way, the photo is resized on the device to at most 2000 pixels on its long side before
    it's stored, and its source link (if any) is kept with it.
- **Style, chosen per device** (it's a setting of this browser, not an event): **frosted panels**
  (the photo sharp, panels frosted glass) or **window** (the app on its own background, the photo in
  a frame: a band across the top on a phone, a column on the left on a computer), or **none**.
- **The subject:** when adding a photo, tap where the subject is. The crop centres on that point
  (`object-position`), so a tall phone photo on a wide screen keeps the horse's face, not its
  forehead. A photo whose shape is the wrong way round for the screen may show whole, with a blurred
  copy filling the sides.
- **Peek** moves the app aside so the whole photo shows, until the next tap.
- Text contrast stays at WCAG AA in both themes and both styles, over light and dark photos (the
  axe check runs with a photo behind).
- Photos can be removed. Removing the last one leaves the app as it is today.

### M2. A different photo each time, but not with every click: Done 2026-12-13, #89
*As someone who opens the app through the day, I want a new photo when I open it and each new day,
and the same one while I'm using it.*
- Ryan, 2026-12-13: *"the photo should change daily and per load - but not per click"*.
- A photo is chosen when the app opens, and again when the date changes while it's open. Moving
  around inside the app (focus pages, History, forms) keeps it.
- It never repeats the last photo shown when there's more than one.
- A small **next photo** control on the home page shows another on request.

### M3. "Let's pick a background" opens the QuickStart: Done 2026-12-13, #89
*As someone new, I want to start by choosing something that keeps me going, and to skip it if I
like.*
- The first QuickStart step: *"Let's pick a fun background: something that moves you, keeps you
  going, or just puts you in a good mood."* Choices: **upload your own**, **pick an example**,
  **search for one**, and **skip**, all of equal weight.
- **Where's the subject?** (UAT #17, built 2026-12-20 on `qs-photo-subject`, passed by Ryan): a photo uploaded or found asks where its subject is, with the same picker as
  Background… (a tap on the photo, or the arrow keys), and **Skip** for the centre. An example
  already has its subject set, so it isn't asked.
- **No QR code** (dropped by Ryan, 2026-12-13). A QR code on a computer was to send people whose
  photos are on their phone to start there instead, but nothing would have joined the two devices.
  Instead, on a computer you choose one background to start with, and bring photos over from the
  phone later through export and import (M4). Ryan: *"we don't want them to wait too long before
  they get used to the export import anyway"*.
- **Examples:** 4–6 public-domain (CC0) photos in the repo, with their licence and source recorded:
  a wide calm landscape, an animal, a sunrise or sky, something warm and homey, water, a garden.
  Each has its subject near the middle so both a phone and a computer crop it well, is at least
  1920 pixels on its long side, and is quiet where the top bar sits. Ryan picked **14** on 2026-12-13,
  listed with their credits in [`example-backgrounds.md`](example-backgrounds.md). None is shown
  unless picked.
- **Search** uses Openverse (Creative Commons and public-domain images, no key needed, so nothing
  secret sits in the public site). Anonymous use is rate-limited, which is fine for choosing a few
  stand-ins until your own photos replace them. The photo's credit is kept with it and shown on peek.
  Openverse indexes only a 960-pixel preview of StockSnap photos (most of its CC0 results), which is
  too small for a computer background, so search either prefers results with larger files or says
  that a photo will look soft on a big screen.

### M4. Photos have their own export, a limit of 35, and import asks about the style: Done 2026-12-13, #89
*As someone who moves between a phone and a computer, I want my photos to come across, and to be
asked how this device should show them.*
- **Photos are backed up apart from the data** (Ryan, 2026-12-13: *"people aren't going to need to
  change their backgrounds as often as we want to backup data"*). Today's export of the event log
  is unchanged, so its bundle needs no new version and older copies of cycle-in still read it.
  The photos get a second file of their own, a *cycle-in photos* export: each photo resized, with
  its subject point and credit. The one Import button tells the two files apart.
- **The photos export is offered when the photos change**: right after one is added, removed or
  given a new subject, the status line offers *"Your photos changed. Back them up?"* It's never on
  the data's schedule (K1), and it doesn't ask again until they change again.
- On import, photos merge like events: one already here isn't added twice. Importing never takes a
  device past the limit; what doesn't fit is said, not silently dropped.
- **At most 35 photos** (Ryan, 2026-12-13). At about 250 KB each (the 13 examples average 252 KB,
  the largest 407 KB), and a third more once written into a file as text, a full set is about
  12 MB, and 19 MB in the worst case. That's under Gmail's 25 MB attachment limit, but close to
  the 20 MB some providers allow, so the export says the file's size, and if it's over 20 MB
  suggests the folder option (K1). With one a day (M2), 35 photos is five weeks before one repeats.
  At the limit, adding says *"You have 35 photos. Remove one to add another."* A photo shown from a
  link, with no copy kept, counts too.
- **The style stays per device.** The photos file records the exporting device's style only so
  import can ask: *"Your other device shows photos as frosted panels; this one uses window. Keep
  window, or switch?"* If this device has never chosen, the prompt offers both and none.
- The export and import flow is made smooth enough to use routinely between a phone and a computer
  (Ryan: *"I really want people to be able to go back and forth between devices"*).

### M6. No white screen before the photo: Built 2026-12-18 (options 1 to 3, and 5 as a choice), passed by Ryan
Ryan, 2026-12-18, after adding a few photos (UAT finding 32): *"when i come back and the background
switches there's a bright white screen while it does"*.

**Likely cause** (read from the code, not reproduced on a phone): the phone has dropped the page, so
coming back reloads it, and each open picks another photo (M2). `index.html` has no colour of its own,
and `main.ts` waits for every stored photo before it draws the board, so until the styles arrive the
browser shows its own white. The dev-server preview makes it longer than production would.

**Options.** Ryan chose 1 to 3 (*"Yeah lets try that"*), and after trying
them: *"I like it"*, with the fade as a choice, the dark start *"either way"*, and *"an option to change
bg only once a day"*. So Background… has **Changing photos on this device**: each time I open cycle-in
(as before) or once a day, and **Fade photos in** (on unless turned off). "Next photo" works either way,
and its photo is then that day's. 4 stays open:
1. **Start dark.** The ground colour, light and dark, in `index.html` itself, with `color-scheme`.
2. **The list first.** Draw the board once the events are read; the photo follows.
3. **Fade the photo in** once it's decoded; on a change while open, the old one stays until then.
   Respect reduced motion.
4. **A tiny blurred copy first,** sharpening into the photo. More work; only if 1 to 3 feel abrupt.
5. **Change photo less often,** such as once a day rather than on each open. Doesn't fix the flash.

The board is also laid out for a photo from its first draw (the last open recorded there was one), so
nothing moves when it arrives.

### M5. Keep photos (and maybe everything) in step through a private repo: Proposed 2026-12-13
Ryan, 2026-12-13: *"I would rather put my photos there and have them available on all my devices
after one setup and then automatically synced when I make changes"*.
- **GitHub Pages won't keep them private.** A personal account publishes Pages only from a public
  repo, or from a private repo on a paid plan with the *site itself* still public. A site only
  readers of the repo can see needs an organization on GitHub Enterprise Cloud.
- **What would work:** a private repo, and a fine-grained GitHub token per device, scoped to that one
  repo. cycle-in reads and writes the photos (and could sync the event log the same way) through
  GitHub's API from the browser. Setup is once per device; a QR code could carry the setup to a
  phone, though it would then carry the token.
- It would be the first credential cycle-in holds, which R2 set aside ("no token for now"). Taking
  it needs its own ADR, and a decision on whether the phone or the computer is the primary device:
  everyday use leans to the phone; the research flow (Epic R) is easier on a computer.

## Epic K: keep it safe, backups
Ryan, 2026-12-13: *"right after they make any progress they should choose a backup strategy and we
should have one we strongly recommend"*, and *"the schedule is most important"*. Everything in
cycle-in lives in one browser on one device, so a lost phone or a cleared browser loses it all.
The recommended way is **email it to yourself**; the same email is how you move to another device
(open it there and import). Photos are backed up apart from this (M4).

**What a web page can do.** It can't send email by itself. The device's share sheet takes the
backup file into a ready-to-send email in two or three taps on Android, iPhone, Macs, and Chrome on
Windows. Where there's no file sharing (Chrome on Linux, for one), it downloads the file and opens
a blank email to yourself, and the file is attached by hand: an email link can't carry an
attachment. Reminders show only while cycle-in is open (ADR-0005's foreground reminders); nothing
arrives on its own until K3. Each backup holds the whole event log, which only grows, so **the
newest backup is all a restore needs**.

### K1. Choose a backup plan after your first progress: Done 2026-12-13, #90
*As someone just getting going, I want to be asked how to keep my progress safe as soon as there's
something to lose, with a clear best choice and a schedule that suits me.*
- **When it asks:** the first time there's something to lose: the QuickStart adds items, or the
  first Done or logged time. Not before.
- **How:** *email it to yourself* (recommended), *save it to a folder you sync* (Google Drive,
  iCloud Files: the share sheet, or a download on a computer), or *not now*, which asks again later.
- **The plan**, chosen once, changeable later; it only ever asks when something has changed since
  the last backup:
  - **Once a day (recommended, the default):** the first time cycle-in is opened each day.
  - **Twice a day:** once in the morning and once from the evening on.
  - **Every 10 changes** (Dones, logged time, edits).
  - **Weekly.**
- The ask is a line on the board, never a pop-up that blocks: *"4 changes since your last backup ·
  Back up now"*. **Back up now** is always there, whatever the plan.
- Every backup email has the same subject, *"cycle-in backup"* and the date, so a filter can match
  it (K2).
- When the last backup was, and the plan, are this device's settings, not events in the log.
- 2026-12-18: **Export events** is dropped (Ryan, UAT finding 23). It wrote the same file as Back up
  without recording a backup, so having both only raised the question of how they differ. **Import bundle…** is now **Import
  backup…**, to match; O10's steps say so.

### K2. Help filing backups in your email: Done 2026-12-13, #90
*As someone backing up by email, I want the backups out of my inbox and old ones cleared away,
without doing it by hand.*
- A short how-to, linked from K1's choice, for making a folder and a filter on the fixed subject:
  Gmail (a filter that skips the inbox and adds a label), Outlook (a rule), iCloud Mail (a rule).
- Clearing old ones after about a week, where the provider can: Outlook's Sweep can delete messages
  in a folder older than 10 days. Gmail can't on its own: a short Apps Script on a daily trigger,
  given to copy in. iCloud Mail has no age-based delete.
- It says plainly that clearing old ones is optional: the newest backup is all a restore needs, and
  a week of them only guards against one bad backup (one sent from a device with nothing on it).

### K3. Backups that need no tap: Proposed 2026-12-13, later
*As someone who forgets, I want backups to happen without my doing anything.*
- A paid service that keeps backups for people (Ryan, 2026-12-13: *"in the future we can add a
  premium service to store backups for people"*), or W7's sending service on Ryan's home box.
- Either is the first thing cycle-in runs on a server: accounts, payment, and people's data held
  by someone else. It needs its own ADRs before any work.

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

### C2. A looping step as a cycle-in task: Built 2026-12-06 on branch `c2-loop-step` ([ADR-0023](adr/0023-a-looping-step-opens-from-the-shows-pasted-player-link.md))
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

### C5. History shows each check-in as what it is: Done 2026-12-13, #73
*As a cello learner looking back, I want each check-in shown as its link, its note, or just its
time, so the history reads at a glance.*
- A check-in with a link shows the link. One with a note shows the note. One with both shows both.
  One with neither shows its time, or time range, alone.
- Check-ins on a looping step (C2) group under that step, as branching-video check-ins already do
  (ADR-0004).

**Order:** words above → C3 → C4 → C5 → C1 → C2. C3 changes what every time-option records, so
it goes first. C1 is in branching-video and can be built in parallel.

## Epic B: a backlog, efforts and due dates
Ryan, 2026-11-22: *"do I have a place to store skills I want to start - like a backlog? Also maybe
concerns I want to put time into - also items I need to remember with a deadline"*. Until these are
built, the list lives in `~/Development/work/personal-backlog/` (its ADR-0001). These stories move it
here.

**"Concern" is now "effort"** (Ryan, 2026-12-13: *"Maybe an "effort""*, and for the prompt, *"how
does "work on" fit?"*). An effort is something you work on, with research and tasks behind it, as
in "Is there an effort you'd like to start? Something to work on, like staying limber." A **skill**
is something you practise. The work index already calls its tracks efforts, and means the same thing:
something worked on over time, with research and a next step written down.

### B1. A "not started" stage for skills: Accepted 2026-11-22
*As someone noticing new skills, I want to capture a skill I might start without it entering
rotation, so I can research it and decide later.*
- A time-option can be added as **not started**: it's never on the board, and it has no cadence yet.
- It can carry notes and links from research.
- **Start cycling** gives it a cadence and puts it into rotation. It's an event, so the history shows
  when it was decided.
- The not-started list is its own view, separate from archived items.

### B2. Efforts: categories that can be parents, and carry a label: Done 2026-12-13, #74 (merged with #89) ([ADR-0025](adr/0025-efforts-are-category-names-with-a-parent-and-a-label.md))
*As Ryan, I want to keep efforts (things I work on, like musicianship or staying limber) above the
skills and tasks that serve them, change how they're arranged as they grow, and see the time each
one gets, so I can tell whether an effort is being covered.*
- Ryan's first one (2026-11-22, then called a concern): *"stay on top of things that go wrong by
  getting older and can be prevented with tasks"*. What it is: *"concerns are like goals and lead to
  research that leads to branching videos or repos and repos contain docs, tasks and branching videos
  that link to and from cycle-in"*.
- **Efforts parent skills, and it all changes over time** (Ryan, 2026-12-13): *"I wonder if efforts
  could be parents of skills though - and maybe we accommodate evolution of efforts where i want
  musicianship to be an effort i want sketching to be a skill i want painting to be an effort and
  that all can flow and breathe and become but always come back to how time is being spent"*.
- **The model, a compromise chosen 2026-12-13.** A category stays what it is today, a name on each
  item and each log entry, and a few new events say things *about* category names:
  - `category-placed { category, parent? }`: Musicianship → Cello. Clearing the parent makes it top
    level again.
  - `category-labeled { category, label: "skill" | "effort" }`: changeable at any time.
  - `category-renamed { from, to }`, read as an alias, so a rename shows everywhere without touching
    old events.
  - Later stories key their own events by name in the same way (R1's research, R4's last review).
  - Derived state gains a category table (parent, label, alias). One new rollup adds minutes up
    through the parents, with a loop guard. Sub-categories stay the level under a category, so
    Musicianship → Cello → Bowing works today.
- **Why not a full tree with ids:** every item and log entry stores its category as a name, so ids
  would change the core types, the `item-added`, `item-recategorized` and `time-logged` events,
  reduce, rollup, select, the screens, bundles and about 34 test sites. Old events would need
  translating forever, and two devices each creating "Cello" offline would make two. The compromise
  changes none of that. Older copies of the app already skip unknown event kinds (`reduce.ts`), so
  sync stays safe both ways. What it gives up: two categories can't share a name ("Cello technique",
  not "Technique"), and renaming needs the alias event. It can still grow into a tree later, because
  these events translate cleanly.
- Acceptance:
  - A category can be labeled skill or effort, placed under another, moved, relabeled or renamed.
    Each is an event, so the history shows how it grew.
  - Time totals add up through parents: Cello minutes count toward Musicianship.
  - An effort can hold links to its research, shows and repos (any `http`/`https` URL).
  - An effort with nothing under it visited in a chosen period is marked so. That answers "am I
    covering this?"
  - **Linking back from a repo or show** needs a stable URL for an effort. With names as identity,
    it's the name (following renames through the alias). The link always points at **the reader's own
    cycle-in** (Ryan, 2026-11-22: *"the linking between repos would only be to their own user's
    cycle-in web, with maybe a reference to the original"*). Making other repos *use* it is Epic D.
- The events and the compromise are [ADR-0025](adr/0025-efforts-are-category-names-with-a-parent-and-a-label.md).

### B2a. Turn an effort's chosen items into small daily steps, with Haiku: Accepted 2026-12-13, after R1 and O4
*As Ryan, I want the items I picked while researching an effort broken into achievable parts that I
add one at a time, so a big goal turns into things I actually do.*
- Ryan, 2026-12-13: *"our next iteration can expand out to the concern of staying physically limber
  or whatever and the flow of researching and laying items / tasks then passing them down to
  achievable bits and adding them one by one"*. Then: *"Hang on we're skipping a step"*, the research
  (Epic R). So this starts from what was chosen in R1, not from tasks Haiku makes up.
- Acceptance (draft):
  - Each item chosen in R1 can be broken into small parts with times (O4's shape: a set-up part and a
    doing part, like the stretching example), and goes through the same "Here's what I'll add"
    confirm.
  - They're added **one at a time**. The rest wait on the effort as next steps (R3) until the person
    is ready.
  - What's added goes under the effort (B2's parent), so its coverage shows.
  - Haiku can suggest the split (O4), but nothing is written without a confirm, and it all works by
    hand without the helper.

### B3. Due dates on one-off time-options: Done 2026-12-13, #75 ([ADR-0026](adr/0026-a-due-date-is-part-of-a-one-off-cadence.md), [ADR-0027](adr/0027-a-dated-one-off-comes-to-the-top-its-own-number-of-days-ahead.md))
*As someone with things that must happen by a date, I want a one-off time-option to have a due date,
so it rises to the top as the date nears and stands out once it's overdue.*
- A one-off time-option takes an optional due date.
- The board orders due items by date, ahead of cadence suggestions as the date nears. An overdue
  item is marked as overdue, the way a passed time-of-day shows orange today.
- Done clears it, as one-off items clear today.
- **Built with each item's own lead time** (Ryan, 2026-12-13: *"We need to allow people to set their
  own timeframe for when an individual item comes to the top"*): "days before" on the add form and
  Change cadence, 3 when blank.

### B4. A reminder for due items: Accepted 2026-11-22 (after ADR-0005's reminders)
*As someone who forgets, I want my phone to remind me when a due item is close.*
- It uses the reminder mechanism ADR-0005 plans for interval cadences. Nothing separate is built
  for due dates.
- **Open question:** a static site can only remind while it's open (ADR-0005's foreground reminders).
  Is that enough, or does this need a push service?

### B6. Days for a weekly item: Built 2026-12-22 ([journal](journal/2026-12-22-11-b6-days.md))
*As Ryan, I want to say which days a weekly thing is for, like watering plants on Saturday or Sunday, so it
shows then and not all week.*
- From setting up a real list for a house sitter (S1). Ryan wants both kinds: any one of its days, and every one.
- **The plan** ([ADR-0062](adr/0062-a-weekly-item-can-have-days.md)): days on Add item, Change cadence and
  the video form; the board, and what's shared or handed over, follow. The QuickStart says where to set them.

### B5. Bring the personal-backlog list over: Accepted 2026-11-22
*As Ryan, I want the items captured in `work/personal-backlog` moved into cycle-in once B1 and B3
exist.*
- Each skill becomes a not-started time-option (B1), and each deadline a one-off with its due date
  (B3). That's done through the existing import, which merges events, or by hand.
- Each item moved is struck in `personal-backlog/PROGRESS.md` with a pointer here.

## Epic A: ask cycle-in, a helper
Ryan, 2026-12-25: *"helping folks set up a key to use haiku as a chat agent to walk them through using the app
to the utmost, especially like - hey will this help me remember to floss - or: I'm not sure but I've heard a
glass of water in the morning is super healthy - and having the agent walk them through setting up a research
project to explore - maybe having well honed instructions for the model, letting them choose their model and
set up cost limits"*. It comes before the rest of Epic R, which it makes easier to reach.

**It replaces O4,** which waited for a server to hold a key. With the person's own key it doesn't need one: Claude's
API answers a web page directly, as GitHub's does (ADR-0046).

**And a free sample first** (Ryan, 2026-12-25, choosing $5 a month and no paid credit for now): one short chat on
Ryan's key, so people see what it does before they're asked to make an account and buy credit (A6). That part
does need a small server.

**What stays true:**
- **Everything works without it.** Every step has its by-hand way, and nobody is asked for a key to begin.
- **It proposes, you decide.** It never writes to the log. It fills in one screen, *Here's what I'd add*, and
  what you agree to is written as the same events Add item writes.
- **It says what cycle-in can't do.** Someone who counts on a reminder that never comes is worse off than
  before they asked.

### Two conversations it has to get right

**"Hey, will this help me remember to floss?"**
> Partly. cycle-in can keep flossing on your list every day and show how often you've done it. It can't
> buzz your phone yet, so you'd need to open it. What helps most is tying it to something you already do at
> night. When do you brush your teeth?

Then one proposal: *Floss, after brushing · every day · part of Health*. Change it, add it, or don't.

**"I'm not sure, but I've heard a glass of water in the morning is super healthy."**
> That's worth a question before a habit, and it's cheap to try either way. Which would you like?

1. **Just try it:** *A glass of water after getting up · every day.*
2. **A quick look:** it searches, and says what it found, how sure it is, and links each source. It's labelled *a
   quick look, not research*, and nothing from it is kept unless you say so.
3. **Research it properly:** together they sharpen the question ("healthier than what, for whom?"), then go to
   A5.

Any two can go together: try it now, and research it later.

### A1. One screen for what's proposed: Built 2026-12-25, passed by Ryan ([journal](journal/2026-12-25-4-a1-pick-and-change.md))
*As someone being offered things to add, I want to see them all, change them, and pick, before anything is added.*
- *Here's what I'd add*: each item with its name, how often, what it's part of and its how-to, each one
  editable and tickable. **Add these** writes them.
- **Built from what's there:** S1's page for a list someone handed over already shows items and asks first, and
  already checks every field, because anyone can write that link.
- **Why it's first:** five things need this same screen, and only one is the helper: a handed-over list (S1),
  the helper (A3), a research site's tasks (`research.json`), an effort broken into small steps (B2a), and
  someone else's effort (D3).
- It needs no key and no AI, so it's useful alone.
- **Built** on S1's page: each thing has a tick and **Change…**, which opens Add item's own questions for it. *Part of* is
  one answer for all of them, as before; the helper may need one each.
- **Quick starts:** none walks it.

### A2. Set up a key, with a limit you choose: Proposed 2026-12-25
*As someone who has never made an API key, I want to be walked through it, and to know what it can cost me, before
I pay anything.*
- **A quick start on What next?, *Set up the helper*.** Its first screen says what it costs, who gets the money
  (Anthropic, not cycle-in), what is sent, and that cycle-in works without it.
- **The steps, as Anthropic's site has them now:**
  1. Make a Claude Console account. It's separate from a Claude subscription. Max, Ultra and Team plans
     include some monthly credit that can be claimed for it; Free and Pro don't.
  2. Buy credit. The least is $5.
  3. Make a workspace called *cycle-in*, so the limit and the key touch nothing else.
  4. Set that workspace's **monthly spend limit**.
  5. Make a key **for that workspace only**, with an expiry date. Paste it here.
- **Three limits, from hardest to softest,** and the screen says which is which:
  | Limit | Who enforces it | What happens |
  |---|---|---|
  | The credit you bought | Anthropic | It stops when it's gone, if automatic top-up is off |
  | The workspace's monthly limit | Anthropic | Requests are refused until next month |
  | *Warn me* and *stop* amounts in cycle-in | This device | It stops asking. Another device doesn't know |
- **cycle-in shows the cost as it goes:** each answer reports what it used, so a chat shows its own cost
  and the month's, on this device. It's an estimate from a price list that ships with the app; the Console
  has the real figure.
- **The key** is kept as a site's key is (ADR-0046): this device only, never in the log or a backup, with **Forget
  key**. It's checked once when it's saved.
- **What needs saying plainly:** Anthropic's guidance is to call its API from a server, not a browser, because a
  key in a web page's code can be copied by anyone who opens the page. Here the key is never in the page's
  code. Each person's own key sits in their own browser. But anything that managed to run in cycle-in's page
  could read it, which is why the workspace, the limit and the expiry date matter.
- **Before building:** walk the five steps on a real phone with a new account. That's most of this story's
  risk, and people will give up at step 2 if they give up anywhere.

### A3. Ask cycle-in: Proposed 2026-12-25, after A1
*As someone with a half-formed idea, I want to say it in my own words and end up with something small I'll
actually do.*
- **Ask…** opens a chat: from the welcome, from What next?, and from the board's menu.
- **It can do four things,** and nothing else:
  - propose items or an effort, on A1's screen;
  - open a part of cycle-in, such as Background… or Backups;
  - look something up in cycle-in's own help, so it answers from what's true now;
  - ask to see your list.
- **It sees only what you type,** until you say yes to *Let it see my list?*. Then it gets the names, how often, and
  when each was last done. Never notes, photos, keys or people you share with, and never anything marked private
  (J2). In demo mode it isn't there.
- **It keeps proposals small:** one thing at a time, and the smallest version that counts.
- **The chat isn't kept** once it's closed, unless you save a line of it as a note.
- **Its instructions are a file in the repo,** drafted in [helper-instructions.md](helper-instructions.md), so
  anyone can read what it's told and suggest better.
- **Its instructions are tested.** A set of real questions, starting with the two above, each with what a good
  answer must and mustn't do ("says it can't buzz the phone"; "doesn't claim water is proven healthy"). It's
  run by hand when the file changes, since each run costs money.
- *Where your things are kept* (O15) gains Anthropic, and what's sent.

### A4. Choose the model: Proposed 2026-12-25, with A3
*As someone paying for it, I want to choose how good and how costly the helper is.*
- Three choices, named by what they're for, with the cost beside each. **Quick is the default.**

  | Choice | Model | Price per million tokens, in / out | A 12-message chat, about |
  |---|---|---|---|
  | **Quick** | Claude Haiku 5.5 | $0.10 / $0.50 | 1¢ |
  | **Thoughtful** | Claude Sonnet 5.6 | $2 / $10 | 16¢ |
  | **Deepest** | Claude Opus 5.6 | $4 / $20 | 32¢ |

- A quick look (A5) adds 1¢ for each web search, plus the cost of reading what it finds.
- **The chat costs are estimates, not measured:** 8,000 tokens of instructions and help, most of it reused
  between messages, 3,000 tokens of conversation on average, and 500 tokens an answer. Measure them in A3.
- At those estimates, $5 is about 500 Quick chats, or 30 Thoughtful ones.
- Prices were read from [Anthropic's pricing page](https://platform.claude.com/docs/en/about-claude/pricing) on
  2026-12-25. They change, so the app's list carries its date and links there.

### A5. From "I've heard that…" to a research project: Proposed 2026-12-25, after A3
*As someone who heard a claim, I want help turning it into a question worth answering, and a way to go and answer
it.*
- **The quick look:** a few web searches, capped, then what it found, how sure it is, and links. It follows
  [research-kit's rules](https://github.com/randallard/research-kit/blob/main/RULES.md) as far as a chat can: an
  article is a claim and not evidence, and "we don't know" is an answer.
- **The hand-off:** the helper drafts the question, what it's for, and what's already been said. Then cycle-in:
  1. adds the effort, if there isn't one;
  2. opens GitHub's *new repo from this template* page with research-kit filled in, as O11 does for a site;
  3. gives the drafted question to paste as the research partner's first message;
  4. keeps the research's address on the effort (ADR-0068, built).
- **The research stays in research-kit.** The notebook inside cycle-in was withdrawn on 2026-12-15, and this
  doesn't bring it back.
- **The gap to close:** research-kit's walkthrough needs a computer, a terminal, uv and Claude Code. Someone who
  asked about a glass of water on their phone will stop there. **To try first:** whether the research partner works in
  Claude Code on the web, with nothing installed. If it does, the walkthrough gets a second, shorter way in. If it
  doesn't, the helper has to say *"this next part needs a computer"* before they start.

### A6. A free sample, on Ryan's key: Accepted in outline 2026-12-25, after A3 has been tried
*As someone curious, I want to try the helper once without an account or a card.*
- **One short chat for each device,** about 12 messages, on Haiku. Then: *carry on with a key of your own* (A2).
- **$5 a month at the most,** set on a workspace of its own at Anthropic, so nothing in cycle-in can go past it. By the
  estimate in A4 that's about 500 chats. When it's gone: *the free sample is used up until next month*.
- **A small server holds the key** and adds the instructions itself, so it can't be used as a general chatbot. It
  limits how long a message is, how many there are, and how often one address asks.
- **It keeps nothing anyone says.** The words do pass through it, on the way to Anthropic, and the first screen says
  so. It counts chats and cost, and nothing else.
- **On a hosted service, not Ryan's home machine,** so strangers never connect to the home network.
- **Shared with reminders:** if the push trial (H1) passes, that needs a server too. One can do both.
- **Not now: paid credit.** From $1, card fees take about a third, and it brings balances, refunds, sales tax and,
  for Ryan, work's outside-activity rules. Looked at again only if people run out and ask.

### A7. Rules that hold: Accepted in outline 2026-12-25, built with A3
Ryan, 2026-12-25: *"we'll have good rules set up for the model right?"* What it's told can slip, so whatever matters is
also held by the code:

| Rule | It's told | The code makes sure |
|---|---|---|
| It doesn't change your log | Yes | It has no way to. It can only fill in A1's screen |
| What it proposes is well formed | Yes | Every field is checked as a stranger's link is; anything else is dropped |
| Private things stay private | – | They're taken out before it's sent anything |
| It costs what you agreed | – | Limits on length and number of messages, and Anthropic's own spend limit |
| A web page can't steer it | Yes | Links show where they go; pictures never load |
| It's straight about reminders | Yes | – so it's tested |
| It isn't a doctor | Yes | – so it's tested |
| A guess isn't called a fact | Yes | – so it's tested |

**The test questions** are in [helper-instructions.md](helper-instructions.md#test-questions). A change to the
instructions isn't merged until they've been run and read.

### What this changes in Epics R, B and D
| Story | As written | With the helper |
|---|---|---|
| **R5** spend a few free minutes | The app picks, by rules | **Still by rules, and needs no key.** Useful every day, so it's first. The helper can talk it over |
| **R3** where I left off | Read from the in-app notebook | Read from the log and each effort's research link; a research site's stage once `research.json` says it |
| **B2a** small daily steps | From items picked in the notebook | From the research's tasks, or a chat. Shown on A1's screen, added one at a time |
| **R4** review an effort | Checks the notebook's sources | research-kit already does the six-month review; cycle-in only says one is due |
| **D1–D4** effort repos | A recipe to take on | D3 uses A1's screen |
| **O12** share an effort | Walks R2, which was withdrawn | Rewrite after D1 |

**Order** (Ryan, 2026-12-25): A1 → A3 on Ryan's own key and phone, to see whether it's any good and what it costs → A6 → A2 and A4 → A5 → R5 → R3 → reading `research.json` with B2a → D1–D4 → R4 and O12. **R5 can go
anywhere,** since it depends on nothing here.

**To decide, each its own ADR once this settles:**
1. **A person's own key in the browser,** given Anthropic's guidance. The other way is A6's server keeping everyone's
   keys, which is worse to lose.
2. **Anthropic's code library, or plain requests.** cycle-in ships no outside code today. The library handles
   streaming and retries; plain requests keep the page small.
3. **What it may see,** and whether *Let it see my list?* is asked each time or remembered.
4. **Links in its answers.** A web page it reads could try to steer it. Links should show where they go, and
   pictures should never load by themselves, since loading one can send words out.
5. **Health questions.** It isn't a doctor. When does it say *ask someone qualified* and stop there?
6. **A way in with no key.** cycle-in could copy a prompt to paste into any AI chat, then read the answer back onto
   A1's screen. It's free for people who already use one, but clumsier.

## Epic R: look into an effort, at your own pace
Ryan, 2026-12-13: *"a concern I'd like to work toward taking care of ( or something maybe improve
that phrasing ) then start a research project take some time looking through the sources and
selecting supporting references and items that feel most important and put those into a repo the
person can come back to and refer people to - then move into the cycle-in task creation - really the
whole flow should be able to build upon incrementally so people can step away and come back at any
point in the research or task building and come back to cycle-in showing where they left off in any
number of concerns or skills"*. And: *"part of the flow might be the review of tasks to see if there
is room to fill in research or see if more recent research has been done"*, and *"if i want to come
to the app and say "how should i spend this 5 minutes of free time" it has suggestions of tasks or
efforts waiting to be fleshed out"*.

**Where it comes from.** This is the flow kiss-ai's journal set out on 2026-09-18 (notice → research
→ decide → long-term plan → weigh it against everything else that takes your time). The research
step is kiss-ai's TCSearch: a search whose answer is one cited, indexed document rather than a list
of links (`work/kiss-ai/`, stalled since July). Here, research starts by hand, and TCSearch or Haiku
can suggest sources later. The weighing step is
[the 2026-09-18 journal](journal/2026-09-18-1-a-finite-time-flow-around-the-fourth-item-source.md)'s
missing piece, and R5 is its first form.

**2026-12-15: research moved out of the app, to [research-kit](https://github.com/randallard/research-kit).**
R1 and R2 are withdrawn. Research on an effort now gets its own repo and site, made from the
research-kit template and worked through with an AI research partner: define, research, verify,
correct, learn the terms, decide, then the skills and tasks that follow. Its
[walkthrough](https://github.com/randallard/research-kit/blob/main/docs/walkthrough.md) is where a newcomer starts (research-kit ADR-0019). The
research site's `research.json` is how cycle-in will read the outcome (kiss-ai's worklist,
step 9). R3, R4 and R5 still stand, reading research from there instead of from an in-app
notebook. The decision and its reasons are in `work/kiss-ai`'s journal for 2026-12-14 and 12-15.

**2026-12-23: the way in from cycle-in** ([ADR-0068](adr/0068-an-effort-links-to-its-research.md),
#180). **Research an effort** is on What next? once there's an effort, and *Research
it…* is on the effort's page: what research is, the walkthrough, and the address of the research once
it has one, which the effort's page then links to (B2's link to research). Reading `research.json` is
still to come.

**The loop:** research (R1) → publish (R2) → tasks (B2a) → review (R4) → more research. Every step
is saved as it happens, so it can stop anywhere, and R3 shows where each one stands.

**Order for B2 and these epics:** B2 → R1 → R3 → R5 → O9 (was O6) → D1 + R2 → B2a → R4 → D6. R5 comes early
because it's useful every day once efforts exist.

### R1. A research notebook on an effort: Withdrawn 2026-12-15, replaced by research-kit (above)
*As someone starting an effort, I want to collect sources, keep or skip each one, and mark the key
references and the items that matter most, a bit at a time.*
- Sources are added by hand (a link and a note) to begin with. TCSearch or Haiku can suggest them
  later (O4).
- Each source can be kept or skipped. A kept one can be marked as a key reference, and an item drawn
  from it (something to do) can be marked as important.
- Every choice is an event keyed to the effort's name, so it syncs and the notebook can be left at
  any point.

### R2. Publish an effort's research on GitHub Pages: Withdrawn 2026-12-15, replaced by research-kit (above)
*As someone with research I've chosen, I want it in a repo with its own page that I can come back to
and send to people.*
- Ryan, 2026-12-13: *"i want to utilize github pages"*.
- **The repo:** a "Create your effort repo" link opens GitHub's "Use this template" page for D1's
  template. The template carries a Pages build, so every commit rebuilds the page (D2). Pages is
  turned on once per repo (Source: GitHub Actions), and cycle-in shows the steps.
- **Getting files in, with no credential:** cycle-in gives a **prefilled-file link** for the research
  doc and one for the task recipe. Each opens GitHub's editor already filled in, and the person
  presses Commit. It works on a phone. A doc too long for a link opens an empty file, and cycle-in
  copies the text to paste. **Download and upload** is the fallback that always works.
- **No token for now.** A repo-scoped GitHub token would let cycle-in commit by itself, but it would
  be the first credential cycle-in holds. It's only reconsidered if the clicks become a chore, with
  its own ADR.
- The ADR for this story records "Pages, with prefilled-file links".
- The effort records its repo's URL (B2's links), and the repo links back (D4).

### R3. Where I left off: Accepted 2026-12-13, after R1
*As someone with several efforts and skills under way, I want one view of where each stands and what
its next step is, so I can choose which to pick up.*
- Each effort and skill shows its stage and next step, for example "Staying limber: 6 sources, 2
  kept, next: pick items", "Cello: section 2 looping since Tuesday", or "review due" (R4).
- It's derived from the log. Nothing extra is stored.

### R4. Review an effort: Accepted 2026-12-13, after B2a
*As someone keeping an effort going, I want to check now and then whether its tasks are backed by
research and whether newer research has come out.*
- An effort shows when it was last reviewed, and R3 marks it "review due" after a set time (a few
  months by default, changeable).
- A review walks two checks. **Gaps:** tasks with no research behind them. **Freshness:** old sources,
  and whether newer ones exist (by hand first; TCSearch or Haiku later).
- What it finds feeds back into R1 and B2a. The repo is updated through the same prefilled-file
  links (R2).

### R5. Spend a few free minutes: Accepted 2026-12-13, after B2 and R3
*As Ryan with a few minutes free, I want to ask "how should I spend these 5 minutes?" and get
suggestions.*
- The person says how much time they have. It suggests a short mix of:
  - **tasks that fit,** judged from how long each has actually taken before (logged minutes);
  - **small next steps on efforts waiting to be fleshed out** (R3): pick one more source, split a
    task into parts, a review that's due.
- It leans toward what's had the least time lately, as the board already does (`select.ts`, inverse
  attention), now counting time up through parents (B2).
- The person picks. It never starts anything by itself. Haiku can explain its picks later (O4), but
  isn't needed.

## Epic D: effort repos people can read, fork and take on as their own
Ryan, 2026-11-22: *"I do want doc repos to contain tasks and shows … the story is for people to be able
to take a look or for me to review the docs I have on a concern or goal and see tasks and branching
videos I have from that repo, then be able to, as a different user, fork it and take it on as my own,
incorporating the tasks into my cycle-in"*. And: *"maybe that means it should be a template, and there
should be an easy way to copy tasks, goals, and whatnot from other people's shared repos"*.

An **effort repo** holds one effort's (or goal's) research docs, its tasks, and its branching-video
shows (B2's "repos contain docs, tasks and branching videos").

**The one design point these stories share:** what an effort repo shares is a **recipe**, the effort
plus its task seeds (name, category, cadence, show links), *not* a cycle-in event bundle. A bundle
(`core/bundle.ts`) carries its owner's whole history, and importing it unions someone else's event
ids into your log. Adopting a recipe instead mints new ids in *your* cycle-in and records where each
piece came from.

### D1. A template for effort repos: Accepted 2026-11-22
*As someone starting on an effort, I want a template repo that already has a place for docs, a task
recipe and shows, so mine is shareable from the start.*
- A GitHub template repo: `docs/` (the research), a recipe file (effort plus task seeds, versioned
  like the bundle format: `format`, `version`), and a `shows/` directory of branching-video
  `config.json` files.
- The recipe validates in CI against cycle-in's seed rules (cadence kinds, categories), so a broken
  recipe can't be merged.
- It holds docs, a recipe and shows, and never progress: no export bundles, no logs (D5's rule).
- One setting says *whose* cycle-in it links to (D4). A fresh copy has none set, so its links offer
  to use the reader's own.

### D2. Read an effort repo: Accepted 2026-11-22
*As Ryan reviewing an effort, or anyone looking at it, I want its docs, tasks and shows on one page.*
- The repo publishes a page (GitHub Pages) that shows the docs and lists the recipe's tasks, each
  with its cadence and category, and the shows, each with a **play** link.
- Each task and show has an **add to my cycle-in** link (D3).

### D3. Take an effort on as my own: Accepted 2026-11-22
*As a different user, I want to fork someone's effort repo, or just copy from it, and bring its
effort and tasks into my cycle-in.*
- From an effort repo's page, or a recipe URL pasted into cycle-in, cycle-in shows what will be
  added: the effort, each task, each show. Then it adds the ones I pick.
- Everything added gets **new ids in my log**. The effort records its source (the recipe URL, and
  the original repo when the source is a fork).
- Adding the same recipe again doesn't duplicate anything. It offers only what's new or changed.
- No one else's history comes with it. Only recipe content is added.
- It works the same whether I forked the repo or only read it.

### D4. Links go to the reader's own cycle-in: Accepted 2026-11-22
*As a forker, I want my copy's links to go to my cycle-in, with credit to where it came from.*
- An effort repo's links (B2's link back, D2's "add to my cycle-in") point at the cycle-in URL set in
  that repo's setting (D1). With none set, they ask the reader for theirs.
- A fork keeps an "originally from <repo>" reference, and never links into the original owner's
  cycle-in.

### D5. Forking cycle-in starts clean: Done 2026-12-13, #72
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
- The same rule holds for effort repos (D1): they hold docs, recipes and shows, and **never
  progress**. A fork of an effort repo brings the owner's research and tasks, not their history.

**Order:** D5 can go any time, since it's mostly docs and one CI check. D1 → D2 → D3 → D4, then D6, come after B2 (efforts
exist in cycle-in) and B1 (not-started tasks).

### D6. A shared index of efforts, and a Discord group: Proposed 2026-12-13, after D1–D3
*As someone in the community, I want to browse efforts other people have started and shared, and
talk about them.*
- Ryan, 2026-12-13: *"This also brings up the idea of community - I'm thinking of a discord group that
  has an indexed page of efforts people have started and shared"*.
- People who choose to share tag their effort repo with an agreed GitHub topic (say
  `cycle-in-effort`). A static Pages site lists them with name, description and owner. Each links to
  its page (D2) and to "take it on as my own" (D3). Still no server.
- The Discord group is where people talk about efforts. It links to the index, and later a bot could
  post newly shared ones. Running the group is outside cycle-in, so this story records the plan.
- Sharing is opt-in, and an effort repo never holds progress (D5's rule).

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

**One short core, then quick starts to branch into** (Ryan, 2026-12-14). The core QuickStart stays
short, works offline on a phone and needs no account: background (M3) → welcome (O1) → a skill, task
or video (O2, O3) → a backup plan (O7). Everything else is its own short quick start, offered on a
**What next?** card (O8): start an effort (O9), use it on another device (O10), start your public
site (O11) and share an effort (O12). Each is saved as it goes, so it can be left and picked up later.
The website isn't part of the first run because it needs a GitHub account and works best on a
computer: two minutes in, on a phone, "make a GitHub account" is where people give up.
Ryan's answers: the backup plan goes **in the core**; the What next? card shows **both** at the end
of the QuickStart and on the board; an effort is **its own quick start**, not a third choice in the
core; the public site is **offered to everyone**.
**Order for these:** O7 → O8 → O10 → O9 → O11 (after W1) → O13 (after O11 and W2) → O12 (after R2).

### O1. A welcome that offers help or gets out of the way: Done 2026-12-13, #71 ([ADR-0024](adr/0024-the-quickstart-writes-only-what-the-add-form-and-c2-already-write.md))
*As someone opening cycle-in for the first time, I want to be asked whether I'd like help, so I'm
walked through it or left alone, as I choose.*
- An empty cycle-in opens on **"Welcome to cycle-in. Want help getting started?"** with **Walk me
  through it** and **I'll find my way**.
- *I'll find my way* shows today's first-run panel. Either answer is remembered, and the
  walkthrough can be reopened from the menu.
- The walkthrough is one pure reducer (question, answers so far, next question), with property
  tests: every path ends at a finished time-option or at a clean exit, and going back never loses an
  answer.

### O2. "Got a skill you'd like to build?": Done 2026-12-13, #71 (ADR-0024)
*As someone new, I want to name what I'm working on in my own words, and have it become my first
time-option.*
- The walkthrough asks **"Got a skill you'd like to build?"**. The answer ("cello") becomes the
  time-option's name and a new category, both of which can be changed.
- It asks how often: **"How often do you want to come back to it?"**, with the cadence choices the
  add form already has, and a suggested default.
- The time-option is written through the same events the add form writes. Nothing new goes in the log.

### O3. "A video or a task to keep up with?": Merged 2026-12-13, #71 (ADR-0024); done when Ryan's water habit goes through on his phone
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

### O3b. Loop part of a video straight from its link (branching-video): Done 2026-12-13, branching-video #90 (its ADR-0042)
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

### O4. A helper that understands plain answers (Haiku): Replaced 2026-12-25 by Epic A (Proposed), which needs no server
*As someone new, I want to answer in a sentence ("I'm learning cello and have a backing track on
YouTube") and have the walkthrough fill in its steps for me.*
- **Opt-in, with a full path without it:** the scripted walkthrough (O1–O3) is the experience for
  anyone who says no, or when the helper can't be reached. This is the-lot's ADR-0006 pattern.
- A free-text answer goes to Claude Haiku, which returns the walkthrough's own answers through a
  forced tool call. The user confirms them before anything is written, and the helper writes no
  events itself.
- **Ryan's example, 2026-12-13:** Haiku opens with *"is there something you would like to work into
  your schedule every day? Let's start with something simple like drinking a glass of water every
  morning"*. The person says *"i want to do 30 seconds of stretching every morning"*, and Haiku
  *"could even skip the multi part question and go straight to"* the parts: *"make sure the
  stretching area is set up"* at 9 pm and *"do 30 seconds of freestyle stretching"* at 5 am, ready to
  confirm. The tool's input is the walkthrough's own `Answers` (core/quickstart.ts). `walk`
  validates it like any typed answer, and `plan` turns it into events, so Haiku can propose but
  never write.
- It can look up cycle-in's own docs (words, how loops work, moving between devices) to answer a
  question mid-walkthrough. This is the-lot's `docs/plans/npc-documentation-lookup.md` plan: a
  keyword index over markdown, not embeddings.
- **More jobs once efforts exist:** suggesting sources in R1, the split of chosen items in B2a, newer
  research in R4, and explaining R5's picks. All optional.
- cycle-in's Pages site has no server, so this needs a key-holding proxy hosted somewhere else. That
  is an ADR before any code, because it is cycle-in's first network dependency and its first data
  sent off the device.

### O6. "An effort to start?": Replaced 2026-12-14 by O9
Ryan, 2026-12-14: an effort is its own quick start (O9), not a third choice in the core walkthrough,
which stays short. The text below is how it was accepted on 2026-12-13.

*As someone new, I want the walkthrough to offer an effort as well as a skill or a task.*
- A third choice next to the skill and the task: *"Is there an effort you'd like to start? Something
  to work on, like staying limber."*
- It names the effort (B2, labeled effort), then offers **Research it first** (R1) or **Go straight
  to tasks** (the walkthrough's task steps, placed under the effort).

### O7. The core QuickStart ends with a backup plan: Done 2026-12-14, #93
*As someone who has just added their first item, I want to choose how to keep it safe before I leave
the walkthrough, rather than be asked later on the board.*
- After **Here's what I'll add** writes the items, the walkthrough's last step is K1's question
  (**Keep this safe**): how (email to yourself, recommended, or a synced folder) and how often (once a
  day by default). The same choices and the same settings as K1; nothing new is stored.
- **Back up now** makes the first backup there and then and goes on to **You're set up**. **Not now**
  goes on too, and K1 asks again on the board the next day, as it does today.
- Skipped when there's nothing to keep (**Not yet** on everything) and when a plan is already chosen
  (the QuickStart run again).

### O8. "What next?": quick starts to branch into: Done 2026-12-14, #94
*As someone set up with a first item, I want to see the next things I could do, take any of them when
I like, and see which I've done.*
- A **What next?** card lists the quick starts, each with a line on what it's for and how long it
  takes: start an effort (O9), use it on another device (O10), start your public site (O11, *"best
  on a computer; needs a free GitHub account"*), and share an effort (O12, shown once an effort has
  kept sources).
- It shows **both** at the end of the core QuickStart and **on the board**, where it stays until
  it's dismissed or everything on it is done. The QuickStart menu always has it too.
- **Before there's a first item too** (Ryan, 2026-12-18): an empty board shows it under the first-run
  buttons, and the QuickStart's welcome has **Show me the quick starts**, straight to the list.
- A finished quick start is ticked. Where the log can tell (an effort exists, a site address is set,
  research is published), the tick is derived from it. Where it can't (the other device), it's this
  device's setting in `localStorage`, as K1's plan is. Dismissing the card is a setting too.
- A quick start left halfway shows where it stopped, and opens there (R3's "where I left off").

### O9. Quick start: start an effort: Done 2026-12-14, #94, "Go straight to tasks" only ([ADR-0041](adr/0041-the-quickstart-writes-only-events-another-screen-already-writes.md), accepted; replaces O6)
*As someone with something bigger to work on, I want a short walk that sets up an effort and gets me
started on it.*
- **"Is there an effort you'd like to start? Something to work on, like staying limber."** It names
  the effort (B2, labelled effort), and offers to place skills under it.
- Then **Research it first** (R1: opens the effort's notebook and asks for the first source) or **Go
  straight to tasks** (the walkthrough's task steps, placed under the effort).
- **Built first with Go straight to tasks only** (Ryan, 2026-12-14): name it, tick what already
  belongs under it, then a first task (or **Not yet**). **Research it first** joins when R1 does.
- Later, B2a (items into small daily steps) follows on from kept research.

### O10. Quick start: use it on another device: Done 2026-12-14, #94
*As someone who wants cycle-in on their phone and their computer, I want to be walked through moving
it, so I get used to export and import early.*
- On this device: back up (K1's file, by email or a synced folder). On the other: open cycle-in,
  press **Import my backup** on the welcome (W15) and choose that file.
- Photos come separately (M4): **Back up photos**, then import them on the other device, which asks
  about the style.
- It ends by saying the two devices don't keep each other up to date by themselves: the newest
  backup is the one to import (M5 and K3 are where that could change).

### O11. Quick start: start your public site: Done 2026-12-14, #95, with W1
*As anyone with a cycle-in, I want to be walked through starting my public site and making a first
post.*
- **Offered to everyone** (Ryan, 2026-12-14), labelled *"best on a computer; needs a free GitHub
  account"*, with a link to make one.
- Walks W1: **Use this template** for `cycle-in-site`, turn on Pages (Source: GitHub Actions), and
  paste the site's address back into cycle-in (W1's event). Then W2, a first post.
- **Last, optional** (W11, 2026-12-20): *Publish from cycle-in in one tap*, adding this device's key.
  **Not now** finishes it just the same.
- Each step is saved, so it can be started on a phone and finished on a computer.

### O12. Quick start: share an effort: Accepted 2026-12-14, after O9 and R2
*As someone with research on an effort, I want to be walked through putting it in a repo I can send
people to.*
- Shown on What next? once an effort has kept sources. Walks R2: make the effort repo from D1's
  template, turn on Pages, and commit the research doc and recipe through prefilled-file links.

### O13. Quick start: publish your first post: Built 2026-12-14, after O11 and W2
*As someone who has just started a public site, I want to be shown how to put something on it.*
- Ryan, 2026-12-14: "Publish your post quick start".
- **On What next? once the site is started** (O11, the address in the log), and ticked once a post
  is in the log (W2's `post-published`), so it shows done on every device.
- **One screen:** what a post is, the site's address, that nothing goes public until it's
  committed on GitHub, where Publish… lives for next time, and the items to choose from (the most
  recently checked in first, up to 8). Choosing one opens W2's own publish form on that item's
  page; from there it's W2 and W3 unchanged.
- No new events and no new publishing code.
- **W11** (2026-12-20): it says which way this device publishes. With a key, Publish puts it on the
  site. Without one, it's committed on GitHub, and **Add a key…** is offered there.

### O14. The QuickStart asks what a task is part of: Done 2026-12-18, #125 ([ADR-0048](adr/0048-an-item-with-no-category-chosen-goes-in-general.md), Accepted)
*As someone new, I want to say what a task is part of, or skip that and sort it out later, so I
don't end up with a category for every task.*
- From UAT findings 5 and 22. Ryan, 2026-12-18: *"it would be better to ask about the category and
  allow Skip to assign later - not create one of the same name"*.
- **The flow** (Ryan, 2026-12-18: *"We should explain the skill will have recurring items that we want
  to keep track of"*, and categories *"help us keep track of how much time we're spending on the
  different priorities"*):
  1. *"Got a skill you'd like to build?"*, saying you'll add the things you do for it and cycle-in
     keeps track of the time you spend on it. The skill is the category.
  2. *"What do you do to work on Cello?"*, something you'll come back to, like practice or scales.
     Then how often, and one time or in parts, as today. Skipping makes one item called Cello.
  3. *"Anything else you want to keep up with?"*, a task or a video.
  4. *"What's it part of?"*, saying categories show where your time goes across what matters to you
     (health, family, musicality, art, education). It offers categories already in use and a box for
     a new one. **Skip for now** puts it in General.
- A video goes on the skill's own item when nothing was named for the skill; otherwise it's an item
  of its own and asks the same, instead of going into "Practice".
- A task or practice in parts keeps its name as the parts' sub-category: "Morning practice in
  Cello · Practice".
- **Change category…** on an item's page, which doesn't exist today, assigns it later. It offers to
  bring the time already logged along.
- The add form's category can be left blank (General).
- An item with its category's name (Cello in Cello) says it once wherever both would show. Built with
  T7.
- **The skill is asked too** (Ryan, 2026-12-18, UAT finding 28): "What's Ukulele part of?" (built
  2026-12-18, `o14-under-what`) puts it under
  Music; Skip leaves it on its own. Not asked when the skill is a category already in use.
- A typed category matches one already in use whatever its capitals ("cello" is Cello).
- **Quick starts:** the core QuickStart (O2, O3) and start an effort (O9), whose first task goes in
  the effort itself.

### O15. A page that says where your things are kept: Built 2026-12-20 ([journal](journal/2026-12-20-17-o15-where-its-kept.md))
*As someone new, I want to know that what I put in cycle-in stays mine, before I trust it with my
days.*
- Ryan, 2026-12-20: *"making sure it's clear to people that none of the general tasks go into the
  cloud at all only on their browser storage and into the backup files that they have complete
  control over - maybe that deserves its own page that opens from a link in the quick start and
  from the footer"*.
- **A page of its own**, opened from a link in the QuickStart's welcome and from every page's footer.
- **What it says, plainly:** your items, check-ins, times and notes are kept only in this browser,
  and in the backup files you make, which go where you send them. There's no cycle-in server and no
  account (ADR-0043).
- **And, just as plainly, what does leave**, each only when you ask, so the page is honest:
  - a post you publish goes to your public site, which anyone can read (W2);
  - with a key, this device talks to GitHub directly to publish, and asks GitHub how a post's build
    went (W11, W17);
  - a background photo search asks Openverse, and a photo from a web address is fetched from there
    (M-stories);
  - a backup by email goes through your own mail app.
- **To check while building:** every place cycle-in reaches the network
  (`src/shell/github.ts`, `openverse.ts`, `images.ts`), so the page lists exactly those. A test could
  keep the two in step: a new kind of fetch fails it until the page says so.
- **Built:** `#kept`, linked from the first QuickStart screen, both welcome screens and the board's
  and History's footers. It closes nothing underneath. `kept.test.ts` keeps its list in step with the
  code's network calls.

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

## Epic T: time that counts itself
Ryan, 2026-12-13, looking at B3's board: *"when one of those is clicked - how much time and how is
that determined gets added to the allotments for that category"*. Today the answer is none. **Done**
records only that the item was done (`item-done`), and a category's today, week and month minutes,
and the balance bar, add up only logged time (`time-logged` minutes, `rollup.ts`
`minutesByCategory`). C3 records a Start-to-Done visit's range, but nothing turns it into minutes.
So most Done clicks count for nothing in the balance.

### T1. Done logs time: five minutes, or what you choose: Done 2026-12-13, #78 ([ADR-0028](adr/0028-a-done-logs-time-five-minutes-unless-chosen-or-already-logged.md))
*As someone marking things done, I want each Done to count toward its category's time, without
being asked every time, and to say how long it took when it was more than a moment.*

Ryan, 2026-12-13: *"go with a default of 5 minutes with an optional log time when clicking done -
like if you just press done it logs 5 minutes but if you ... i don't know long press or a dropdown
on the button to choose the amount of time?"*
- **A plain Done logs 5 minutes** to the item's category (and sub-category), as a `time-logged`
  entry against the item, on the day Done counts for. The 5 is a config value (`doneMinutes` in
  `core/config.ts`), so a fork can change it, and the status line says what was logged ("done — 5m
  to home").
- **Choosing the time: a small menu beside Done** (a split button: `Done ▾`), rather than a long
  press. A long press can't be discovered, has no keyboard or screen-reader equivalent, and on a
  phone it competes with the browser's own long-press menu. The menu lists:
  - **since Start**, when the item has an open visit today (C3), with its minutes ("since Start —
    25m");
  - a few amounts: 5, 10, 15, 30, 45 and 60 minutes;
  - **no time**, for a Done that shouldn't count;
  - **other…**, which opens the existing minutes box.
- **Taking it back:** the logged minutes are an ordinary log entry, so they can be corrected or
  removed like any other (`log-corrected`, `event-retracted`), and History shows them. (Those events
  exist in the core; nothing in the app sends them until T2.)
- Only Dones from now on log time. Past Dones stay as they were: this adds no entries to old data.

**For the ADR when it's built:**
- **Double counting:** if time was already logged against the item during the same visit (Start, then
  Log time…, then Done), should a plain Done still add 5 minutes? The proposal is no: Done adds
  nothing when the visit already has logged time.
- **A forgotten Start:** "since Start" on a visit left open all day would offer hours. The proposal is
  to leave it off the menu past a cap (say 3 hours), so it's never one tap away.
- **Whether Done writes one event or two:** `item-done` plus a `time-logged` keeps today's events
  and lets older copies of the app count the minutes too. Adding minutes to `item-done` would be one
  event, but older copies would ignore them.
- Held items, and a Done on the board's strip versus a category panel, behave the same.

**Order:** after B3. It's independent of B2 and of the epics after it.

### T2. Fix a logged entry: Done 2026-12-13 ([ADR-0029](adr/0029-a-corrected-entry-shows-its-old-value-in-the-items-log.md))
*As someone who logged the wrong amount, I want to change or remove that entry, so my totals say
what really happened.*

Ryan, 2026-12-13: *"wondering if we have a way to update entries like if a three hour entry we want
to change to 1 hour"*. The core already has both halves: `log-corrected` patches an entry's minutes,
category, date, notes, tags and the rest, and `event-retracted` takes an event out of the fold; the
original stays in the log either way (ADR-0003). Nothing in the app sends either one.
- **Edit:** each time entry in an item's log list gets a small edit control. It opens a box with the
  entry's minutes and date. Saving writes one `log-corrected` with only the fields that changed, and
  the status line says what changed ("home: 3h00 → 1h00 on Dec 13").
- **Remove:** marks the entry removed with a `log-corrected` (`removed: true`), not a retraction,
  so it stays in the item's log struck through, with **Put back**, and Undo in the status line (T3's
  pattern). A retraction can't be put back (ADR-0029).
- **History's Entries list is the master log**, and shows the same trail: corrected entries as
  `1h00 (was 3h00)`, removed ones struck through with Put back (ADR-0029). Ryan, 2026-12-13: *"Is
  there a master log? That's what i was thinking of where the item removal should appear"*.
- **Every item name in History links to the item's page**, archived and finished items included.
  Their pages already work (they show the log and Unarchive); today nothing links to them.
- **"Show all in this period"** under History's list, which today stops at the 15 most recent, so an
  older correction or removal can still be found.
- **Covers every time entry**, including a Done's own minutes (T1), so a plain Done that logged the
  wrong amount is fixed the same way.
- **Tests:** a property that the rollups after a correction equal the rollups of a log where the
  entry was written with the new values; an e2e that corrects 180 to 60 and checks home's minutes.
- **For the ADR:** whether the lists show the trail ("1h00 (was 3h00)") or only the current value,
  and whether a removed entry stays. [ADR-0029](adr/0029-a-corrected-entry-shows-its-old-value-in-the-items-log.md)
  proposes both, in the item's log and History's list.

**Order:** after T1. Independent of B2.

### T3. Undo a Done: Done 2026-12-13 ([ADR-0030](adr/0030-undo-a-done-retracts-what-it-wrote-from-the-status-line.md))
*As someone who tapped Done on the wrong item, I want one quiet tap to put it back, with its minutes
taken back too.*

Ryan, 2026-12-13: *"an unobtrusive confirmation like a [toast] that has a link where you can undo and
have the item added back if you accidentally clicked done"*.
- **Where:** the status line that already confirms each Done ("marked "Pay the plumber" done · 5m to
  home") gets an **Undo** button beside it. No new toast component: the status line is already the
  app's quiet confirmation, and it's a `role="status"` live region, so screen readers hear it too.
- **What Undo reverses:** everything that Done wrote, and nothing else: an `event-retracted` for the
  `item-done`, and one for T1's `time-logged` (`via: "done"`) when there was one. The item comes back
  where it was, its cadence clock and visits as they were, and the minutes leave the category.
  A Start before the Done isn't touched, so "since Start" works again on the next Done.
- **How long it stays:** until the next action replaces the status line, or a page change. No
  timer: a timer that hides the button while you're reading it is the opposite of unobtrusive.
- **Undo is itself a status line** ("put back "Pay the plumber" · 5m taken back"), with no redo.
- The same status-line Undo serves T2's Remove, where it writes a `log-corrected` that puts the
  entry back rather than a retraction.
- **Tests:** a property that Done then Undo folds to the same state as never having pressed Done
  (items, rollups, visits); an e2e on the strip and a category panel.

**Order:** before T2, since T2's Remove reuses it. Small: one button and two retractions.

### T4. The master log shows what happened to items: Done 2026-12-13 ([ADR-0033](adr/0033-the-master-log-lists-item-events-from-the-live-event-log.md), [ADR-0034](adr/0034-the-master-log-shows-each-item-change-as-its-own-row.md), both Accepted)
*As someone looking back over a week, I want History's list to show what I did to items, not only
the time I logged, so I can find when something was done, archived or changed.*

Ryan, 2026-12-13, asked whether item events like archived and done should be in the master log too:
*"Yes, plus item events"*. Today History's Entries list holds only time entries (`time-logged`,
check-ins); item events are in the event log but on no list except an item's own page.
- **Which events get a row:** added, renamed, moved to another category, cadence changed, done,
  archived and unarchived, held and released. Not: page-open Starts, impressions, dismiss-for-today
  or priority bumps. Those are many, automatic or momentary, and would bury the rest.
- **How a row reads:** the date, the item (a link to its page, as in T2), and what happened, in
  words ("done", "archived", "renamed from Plumber", "cadence: daily → weekly"), with no minutes.
- **A Done that logged time is one row,** "done · 5m", not two: T1's `via: "done"` log is folded
  into its Done.
- **A filter above the list:** Everything, Time only (today's list) and Item changes, remembered
  for the session. It starts on Everything.
- **Sums don't change:** the chart, tiles and totals still count only minutes.
- **For its ADR:**
  - whether a Done taken back with Undo (T3) leaves a row ("done, undone") or none. The proposal is
    none: Undo is for a slip moments after it happened, and a row would record the slip, not the
    day;
  - whether rows for one item's quick run of changes (renamed twice in a minute) collapse into one.
- **Tests:** a property that every listed row comes from a live event of a listed kind, and that the
  minute totals are the same with item rows shown or hidden; an e2e that archives an item and finds
  it, linked, in History.

**Order:** after T2, which builds the list's links and "show all".

### T5. Remove a Done from History, after the fact: Built 2026-12-17 ([ADR-0047](adr/0047-a-done-can-be-removed-from-history-after-the-fact.md), Accepted)
*As Ryan, I want to take back a Done I pressed by mistake, even after its Undo is gone.*
- Ryan's phone run, 2026-12-17: a double tap on Done left two "done" rows for "Take Beatrice around
  the property", and nothing could remove the extra one (UAT finding 13).
- The Entries panel's gear (⚙) opens a menu with **Remove a Done…**, which shows **Remove…** on each
  Done's row until **Finished**. Remove… asks *Remove this Done?* in the row (**Remove**, **Keep**).
  Remove takes back exactly what that Done wrote: the Done and its own minutes.
- **Quick starts:** none walk History or Done, so none change.

### T6. The focus page keeps today's done items: Done 2026-12-17, #119
*As Ryan, I want to get from a category's focus page to what I did there today, after it's done.*
- Ryan's phone run, 2026-12-17 (UAT finding 6): once an item is done it leaves the focus page's
  list ("Caught up here for now"), so there was no way from there to its log entries.
- The focus page lists **Done today** under the category's items: each item in the category done
  today, with the minutes logged against it today (or "no time"), the whole row a link to the
  item's page. Only on the focus page; the board's panels stay as they are. `doneOnDay` in
  `core/donetime.ts`.
- **Quick starts:** none walk the focus page, so none change.

### T8. Each focus page has its own history: Built 2026-12-19, passed by Ryan
*As Ryan, I want to see what happened in one category, where I'm already looking at it.*
- Ryan, 2026-12-19: *"the history for anything that can be focused on to be added to a panel visible
  on that item's focus page - make sure that history has the gear but is filtered to what is
  focused"*.
- A **History** panel under the category's own: its entries and everything under it (Music has
  Ukulele's), from any date, the 15 most recent first with **Show all**. The same rows, gear and
  Everything / Time only / Item changes as History.
- **Quick starts:** none walk the focus page, so none change.

### T7. History says what happened, and when, and fits a phone: Done 2026-12-18, #124
*As Ryan, I want each History row to say what it records, so rows for one item don't look like
repeats, and to read it on my phone.*
- Ryan's phone run, 2026-12-17 (UAT finding 12): three "Take Beatrice…" rows looked like repeats;
  they were a Done, another Done and the add, but nothing said so, no row had its time of day, and
  at phone width the time column was cut off (5m read "5"). Ryan: *"there should be a column for
  what the entry is logging … item created, activity time logged, checking in"*.
- Each row starts with **what happened**: Added, Done, Renamed, Moved, Cadence changed, Archived,
  Unarchived, Held on list, Released, Time logged, Check-in (an entry with a link or a note, or no
  minutes). **When** gives the day and, when it happened that day, the time of day. A rename, move
  or cadence change keeps its detail beside the name ("from Plumber", "daily → weekly").
- On a computer what happened is its own column. On a phone (640 px and under) each row stacks:
  what happened · when, with the minutes at the right; the name; the category; sub-category and
  tags only when set.
- The time is said once, under When: a range when the entry closed a visit, and no clock time for an
  entry logged for an earlier day. A Moved row shows the category the item went to, with the one it
  left beside the name (UAT findings 24 and 25, 2026-12-18).
- An item with its category's name says it once, with the category's colour beside it. A Moved row
  still names both.
- **Quick starts:** none walk History, so none change.

## Epic W: a public web people can follow
Ryan, 2026-12-13: *"I want to be able to have a public page that I publish chosen selected items to
that people can subscribe to different categories and maybe even tags"*, and *"I do want this
worked in so that anybody that forks a project for their own cycle in has the means to start their
own public site"*.

**The shape: publish on your own site, then send copies elsewhere (POSSE).** One public site, on
GitHub Pages, holds every post. Every other platform is a channel pointing back to it, so no
platform owns the posts and a fork gets the same setup. Decided with Ryan the same day:
- **One public site,** not one per effort.
- **One post per publish.** Each item's page on the site gathers its posts.
- **A post is a small blog post:** the video, the images and the notes, with the item's name,
  category, tags and date.
- **The free channels come first:** feeds, Bridgy Fed, and share links (including X).
- **Email starts on Buttondown,** with Ryan's own email service to follow.
- **The home-box service is its own project** (*"yes on #3"*), shared with the-lot. It isn't
  created yet; it starts from `cr-ci-cd-rust-typescript-template` when Ryan says so.

Checked on 2026-12-13, to confirm again when each story is built:
- Bridgy Fed makes a site with an Atom or RSS feed followable from Mastodon and Bluesky, with no
  account (fed.brid.gy/docs).
- Instagram's publishing API needs a professional (creator or business) account and a Meta app with
  `instagram_content_publish`, and allows 50 posts a day.
- Amazon SES sends at $0.10 per 1,000 emails à la carte. New accounts start on a plan introduced in
  July 2026, whose rate wasn't confirmed.
- Buttondown's RSS-to-email can send to subscribers by tag. Its free tier (reported as 100
  subscribers) and its list export weren't confirmed from Buttondown itself.

### W1. Start your public site: Built 2026-12-14 on branch `o11-public-site`, through O11 ([ADR-0035](adr/0035-the-public-site-is-its-own-repo-from-a-template-written-with-no-token.md), Accepted)
*As someone with a cycle-in, mine or a fork, I want to start my own public site in a few clicks, with
no server and no password in cycle-in.*
- **A template repo, `cycle-in-site`.** It carries the site build (GitHub Actions to Pages) and a
  config file: the site's title, its author, and its email setting (Buttondown, the home service,
  or none).
- **"Start your public site" in cycle-in** opens GitHub's "Use this template" page for it, then
  shows the one-time steps: turn on Pages, with Source set to GitHub Actions.
- **The site's address is stored in the person's own log** (an event), not in the code. So a fork
  never points at Ryan's site (D5), and every fork can start its own.
- **For its ADR:** the public site is a separate repo from a template, written through
  prefilled-file links with no token (as R2 decided for effort repos). Its posts are never in the
  cycle-in repo, which forks copy.

### W2. Publish a post: Built 2026-12-14 (ADR-0042), after W1
*As Ryan, I want to publish an item or one of its check-ins as a post, see exactly what will be
public first, and have it on my site in one commit.*
- **Publish** on an item, or on one check-in, opens a preview of the post: title, category, tags,
  date, the video (embedded from its link), the notes as the body, and the images (W3).
- **Confirming opens a prefilled-file link:** GitHub's editor, already holding the post's Markdown
  file with its details at the top. Ryan presses Commit, which works on a phone.
- **One post per publish.** Publishing the same item again makes a new post, and the item's page
  gathers them.
- **cycle-in records that it was published** (an event with the post's path), so the item shows
  "published" and links to the post. Nothing is ever published without this step.
- *2026-12-23 (the design pass, #181):* the preview ends in two numbered steps, **Open GitHub to
  commit** and **I've committed it**. Once GitHub has been opened, the second is the main button. Edit,
  Save for later and Cancel are quiet links under them.
- *Built 2026-12-14:* the preview shows the fields and the exact file; the post is recorded when Ryan
  presses "I've committed it" (ADR-0042), not on opening GitHub. The video shows as its link in the
  preview; the site embeds it. A post too long for a link is copied and pasted instead. Images wait
  for W3.

### W3. Images for a post, with the location taken out: Built 2026-12-14, with W2
*As Ryan, I want to add photos to a post from my phone, without my location going public.*
- Phone photos carry their GPS location. On a public repo the uploaded file itself is public, so
  the location has to come out **before** upload, not at build time.
- **"Prepare images"** in the publish step: cycle-in re-encodes each chosen photo in the browser,
  which drops location and all other metadata, and resizes it to web size. Then it opens GitHub's
  upload page for the post's folder, with the cleaned files ready to save or share.
- **Videos stay on YouTube** (or as branching-video player links) and are embedded. They don't go in
  the repo.
- Later options, not now: keeping photos in cycle-in itself (M1 stores photos on the device), or
  the home service processing and pushing images. The site never serves images from the home box,
  so it stays up when the box is down.
- *Built 2026-12-14:* up to 6 photos, each redrawn on the device at 1600 px (M1's `readPhoto`),
  which takes out GPS and all other metadata, and each with a required description (the site's
  `alt`). The site's build refuses a post without its photos and photos without a post, so a post
  with photos goes up as **one commit**: save `index.md` and `photo-1.jpg`…, then add them all on
  GitHub's upload page for the post's folder. A post without photos keeps W2's one link.

### W4. The site: posts, item pages, categories, tags and feeds: Built 2026-12-13 in [cycle-in-site](https://github.com/randallard/cycle-in-site) (its PRs #1 and #2), live at https://randallard.github.io/cycle-in-site/
*As a reader, I want to read Ryan's posts, follow just the categories or tags I care about, from
whatever I use.*
- **Pages:** a page per post, an item's page gathering its posts, a page per category and per tag,
  and a home page with the latest posts.
- **An Atom feed** for everything, for each category and for each tag.
- **Followable from Mastodon and Bluesky through Bridgy Fed:** the site's feeds and post markup
  (microformats) are what it needs. The home page says how to follow ("search for this site's
  address").
- The build is small, with few dependencies, under the same supply-chain rules as cycle-in.
- **As built:** the post format is cycle-in-site's ADR-0012, and the themes and their slots are its
  ADR-0011, with the `plain` theme. The footer carries the follow line and W9's "Made with
  cycle-in" credit, which links to this repo until the splash page exists. Not yet tried: a
  first real post, and following it through Bridgy Fed.

### W5. Share links on every post: Built 2026-12-14 in cycle-in-site (its PR #5, its ADR-0013), after W4
*As Ryan, I want to send a post to Facebook, X, Bluesky, Mastodon, Threads or Pinterest in one tap,
and to Instagram with the image and caption ready.*
- Each post page has share links that open the platform's own post box, filled in with the title
  and the link: Facebook, X (`x.com/intent/post`), Bluesky, Threads, Pinterest (with the image),
  and Mastodon (asks which server). No credentials, no API.
- **Instagram has no web share link:** the post page offers the image and a copy-caption button,
  for posting from the app.
- Automatic posting (Bluesky, Mastodon, then Instagram through a creator account) comes with the
  home service (W7). X's API is paid, so X stays a share link.
- *Built 2026-12-14:* a "Share this post" section on every post page. The five links are plain
  links; Bluesky's 300-character limit shortens the title, never the link. The Mastodon server box
  (remembered in the browser) and the Copy caption button come from the site's one small script,
  on post pages only (cycle-in-site ADR-0013, Proposed); without it every link still works.

### W6. Subscribe by email, by category: first step Built 2026-12-14 in cycle-in-site (its PR #7, its ADR-0014), after W4
*As a reader, I want new posts in the categories I choose by email.*
- **A sign-up form** on the site with a checkbox per category. Tags stay feeds-only, since each
  emailed tag needs its own sending rule.
- **Which service sends is the site's config:**
  - **Buttondown** first: each checkbox is a subscriber tag, and one RSS-to-email automation per
    category feed sends to that tag, as a draft to check or straight out.
  - **The home service** later (W7).
  - **None:** each category shows a "get it by email" link to a reader-side feed-to-email service
    instead.
- Switching from Buttondown to the home service means exporting the list and changing the config.
- **Before building:** confirm Buttondown's free-tier limit, tag-filtered RSS automations on that
  tier, and list export.
- *Built 2026-12-14, the "none" option:* Buttondown's tags and RSS-to-email are $9 a month each,
  and no per-feed tag filter is documented (journal 2026-12-14-8), so Ryan chose no sending service
  first. Each category page has "get it by email" and the footer "by email", linking to Feedrabbit
  with the feed filled in; the reader signs up there and the site keeps no list. `email_link` in
  `site.yaml` picks another service or turns it off. A Buttondown or W7 sign-up form is a later
  decision, and moving to one means readers sign up again.

### W7. Ryan's own sending service on the home box: Proposed 2026-12-13, a separate project
*As Ryan, I want my own email list and automatic posting, with no subscriber cap, shared by
cycle-in's site and the-lot.*
- **Its own repo,** from `cr-ci-cd-rust-typescript-template`, running on the home box. It isn't
  created yet.
- **What it does:**
  - keeps the subscriber list;
  - runs sign-up with an email confirmation, and the unsubscribe links;
  - reads the site's feeds and sends each new post to the right categories;
  - later, posts to Bluesky and Mastodon (then Instagram) with credentials that live only there.
- **Mail goes out through a sending relay (Amazon SES or similar), never from the home connection,**
  whose mail is mostly blocked or marked as spam. At SES's à la carte $0.10 per 1,000, 500
  subscribers × 8 posts a month is about $0.40.
- **Needs:**
  - its own domain, with email-authentication records (SPF, DKIM, DMARC);
  - an unsubscribe link and a postal address in every email (US law; a PO box works);
  - a way in from the internet with no open router ports (Cloudflare Tunnel or Tailscale Funnel);
  - backups of the list.
- **While the box is down,** sign-ups fail and sends wait.
- **Forkers:** each runs their own copy, or uses Buttondown. Hosting lists for other people is a
  later decision, because it means holding their subscribers' addresses and sharing a sending
  reputation.

### W8. Banners and ads on the site: Proposed 2026-12-13, after W4
*As Ryan, I want to put my own banners on my site, and later turn on an ad service, without either
being forced on anyone who copies the template.*
- Ryan, 2026-12-13: *"some custom banners as well as the option for ad services"*.
- **Custom banners first.** They're a `banners` list in the site's config: an image, a link, alt
  text, a slot (top, after the post, sidebar) and, optionally, the categories they show on.
  - The build places them, so there's no script, no tracking and no consent banner.
  - They can go in emails too (W6, W7), since a banner is just an image and a link.
- **An ad service behind config.** An `ads` section takes the service and the person's own
  publisher ID, and the build adds the service's script only when that's filled in. A copy of the
  template shows no ads until its owner adds theirs.
- **Before an ad service goes on:**
  - **A custom domain.** AdSense reads `ads.txt` at the domain's root, which a project site
    (`<user>.github.io/<repo>/`) can't serve. cycle-in-site ADR-0004 already allows a custom domain
    through config.
  - **A consent banner for readers in the EU and UK**, since ad networks set tracking cookies.
    Google requires a certified consent tool there.
  - **Enough real posts for the service's review.**
  - **GitHub Pages' terms:** Pages isn't for sites "primarily directed at" commerce. Ads on a
    personal blog aren't clearly covered. If ads ever become the site's main purpose, move host;
    the site is static, so that's easy.
- Every theme's layouts keep the banner and ad slots, so switching theme never drops them
  (cycle-in-site's themes ADR).

### W9. A "Made with cycle-in" credit, and a cycle-in splash page: credit Done with W4; splash page Done 2026-12-25, #186 ([journal](journal/2026-12-25-1-w9-the-about-page.md))
*As Ryan, I want readers of a site to be able to find cycle-in, without making the credit a
condition of using it.*
- Ryan, 2026-12-13: *"Maybe not required... but maybe -... a Simple link to a cycle in splash
  page?"*
- **The licence doesn't require it.** MIT and Apache ask only that the licence notice stays in
  copies of the code, so the credit is a default, not a condition.
- **The footer line "Made with cycle-in".**
  - It's on by default in the template, and one config line (`credit: false`) turns it off.
  - It's plain text with a link: no logo, no script, and no tracking or referral code on the link.
  - It points at Ryan's splash page, and a forker can leave it there or point it at their own.
- **The splash page.** A short static page in the cycle-in repo, served next to the app on its
  Pages site. It says:
  - what cycle-in is: a habit and practice log whose data stays on your device;
  - **Open the app;**
  - **Start your own public site** (the cycle-in-site template);
  - **Make your own cycle-in** (fork the repo).
- The app itself stays where it is; the splash is a separate page, so nobody's links to the app
  change.
- **Reshaped 2026-12-25,** now that streams and Discord will send people here (Epic G): it's for someone who
  has never seen cycle-in, not only a site's readers. One main button, **Open cycle-in** (Ryan's choice over
  three equal ones); the public site, a copy of your own and helping out are small links lower down. Ryan's
  headline: *"More of what matters, doing it all, one bit at a time"*. It's `public/about.html`.
- **The credit points at it** since cycle-in-site `v1.2.1`.
- **Quick starts:** none walks this page.

### W10. Save a post for later, or just for me: Built 2026-12-19, passed by Ryan ([ADR-0051](adr/0051-a-saved-post-is-in-the-log-and-its-photos-in-the-photos-backup.md), Accepted)
*As Ryan, I want to write a post when it happens and publish it later, or keep it in cycle-in
without publishing it at all.*
- Ryan, 2026-12-17 (UAT on his phone, writing a post about walking Beatrice): *"I don't want to
  publish now… i want to create the post and publish it later or be able to just save it for myself
  in cycle-in"*.
- **Save for later** beside Preview, on the form and on the preview itself. A saved post keeps everything:
  title, notes, tags, and its photos (already cleaned, as W3 does).
- **Saved posts show on the item's page**, in a panel of their own marked *not published*. Opening
  one goes back to the form: change it, publish it, keep it, or delete it.
- **"Just for me" is a saved post that's never published.** Nothing about it is public, and it
  leaves the device only in backups.
- **Category posts (W12) are the same,** on the category's focus page.
- **It works before there's a public site.** Save needs none; the form also offers to start one.
- **The item page's button becomes "Create a post…"**, as History has it, since a post needn't be
  published.
- **Starting a post while another is unfinished (W13)** also offers to save the first one.
- **Where it's kept:** the words in the log, so in every data backup; the photos in the photos backup.
  Delete takes it off every list, and says its words stay in the log.
- **A saved post needn't be complete:** no title, or a photo not yet described, can wait until it's
  published.
- **Quick starts:** O13 (publish your first post) says **Save for later** keeps a post, and that it can
  stay just for you; its form has the button. O11's last screen names **Create a post…**.

### W11. Publish in one tap: Accepted 2026-12-17 ([ADR-0046](adr/0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md), Accepted)
*As Ryan, I want Publish to put the post and its photos on my site without saving files and going
to GitHub.*
- Ryan, 2026-12-17: *"Combine 2 and 1 so the app falls back to 1 if no key"*.
- **With a key** (a fine-grained GitHub token for the site repo only, Contents read and write, added
  once per device and never in backups): Publish → the preview → Publish commits the post and its
  photos in one commit, and records it.
- **Without one:** **Share the files** opens the share sheet with all of them at once; then GitHub's
  upload page, as now. Where a browser can't share files, **Save all** downloads each, as now. **Built
  2026-12-20 on `share-the-files`, passed by Ryan.** With a key: adding one and publishing with
  it, built on the same branch the same day.
- The key's steps live with the site's settings, beside the site's address (O11).
- **Before a key can be saved:** a content security policy ([ADR-0052](adr/0052-the-page-carries-a-content-security-policy.md),
  Accepted), and W15's move.
- **Quick starts:** O11 gains an optional last step, *Publish from cycle-in in one tap*, that walks
  making the key and adding it; O13 says which path this device will take, and offers adding a key
  when there's none. **Built 2026-12-20 on `quick-starts-key`, passed by Ryan.**

### W12. Create a post from anything in History: Built 2026-12-19, passed by Ryan ([ADR-0049](adr/0049-a-post-can-be-about-a-category.md), Accepted)
*As Ryan, I want to write a post from whatever I just logged, or even from adding something, to say
what I was thinking.*
- Ryan, 2026-12-19: *"anytime I just log time I'd like to be able to create a post from that. On
  History add to the gear 'create post from item'. Even an 'add' could be describing the thinking -
  we'd need a place to add notes and video link and pics"*.
- The Entries gear has **Create a post…**, which shows **Create post…** on each row until one is
  chosen or **Finished**. Meanwhile a tap anywhere on the row chooses it (UAT finding 34). It opens W2's form right there, under the row: title, tags, video,
  photos, notes. A check-in's note and link start it.
- Time logged on a category with no item can be a post too, about the category.
- What's typed is kept while the list is filtered, and after that by W13.
- **Quick starts:** O13 mentions the gear.

### W13. An unfinished post isn't lost: Built 2026-12-19, passed by Ryan ([ADR-0050](adr/0050-an-unfinished-post-is-kept-on-this-device-only.md), Accepted)
*As Ryan, I want to switch to another app while writing a post, GitHub included, and find it as I left it.*
- Ryan, 2026-12-19: *"when i change applications on my phone, i was previewing a post, but when i came
  back it refreshed the page and my post preview was closed"* (UAT finding 37).
- The post, its photos and its preview are kept on this device as they're typed. After a reload it's
  at the top of the page, with the same folder and date if it was previewed.
- On any other page, a line at the top says it's there: **Continue** or **Discard**. One at a time:
  starting another asks about the first.
- Opened and left untouched, there's nothing to keep.
- **Quick starts:** O13 opens the same form, which says what you write is kept, so it doesn't change.

### W14. All saved posts from the board: Built 2026-12-19, passed by Ryan
*As Ryan, I want to see every saved post from the home screen, without remembering what it was about.*
- Ryan, 2026-12-19: *"i would like a way to see all saved posts from the Home Screen"*.
- **Saved posts (2)** at the top of the board, beside History, when there are any. It opens a page with
  all of them, last saved first, each saying what it's about with a link to that page.
- A tap anywhere on a post's row opens it (Ryan: no Open button), here and on item and category pages.
- Opening one shows the form on that page: change, publish or delete it there.
- **Quick starts:** O13 says where they're listed.

### W15. cycle-in has an address of its own: moved 2026-12-20; import on the welcome passed by Ryan the same day ([ADR-0053](adr/0053-cycle-in-moves-to-an-address-of-its-own.md), Accepted)
*As Ryan, I want nothing but cycle-in to be able to read my log, or a key to my site.*
- **Every device is backed up first.**
- **Ryan makes the organization** on GitHub, named with their initials and `cycle-in`; the repo is transferred to it and deploys there.
- **The old address says it has moved,** still opens what's on the device, and walks the move: save or
  publish an unfinished post, back up the data, back up the photos, open the new address, import both,
  then clear this copy. **Clear this copy…** only shows once everything is in a backup, asks first, and
  removes only what's cycle-in's: the account's other sites keep their data at the same address.
- **The new address, when empty,** offers importing from the old one beside starting fresh: **Import my
  backup**, on the welcome's first screens. It takes the data and photos files together.
- **Forks too:** SETUP starts with a free organization for the fork, named the same way, and cycle-in won't save a key when it
  shares an address with the person's public site (Ryan: *"will this organization set up work for others to
  use the way we've got laid out here?"*).
- Links that name the old address or repo are updated (README, SETUP, cycle-in-site's credit link,
  research-kit's walkthrough).
- **Quick starts:** O10 (another device) and O7 name the address from the page itself, so they follow.

**Order:** W1 → W2 + W3 → W4 → W5 → W6 (Buttondown); W10 and W11 after W3, in either order. W7 runs as its own project alongside, and W6
switches to it when it's ready. W9 lands with W4; W8's banners after W4, its ad service once there's
a custom domain and enough posts.

### W16. A site gets the template's later fixes by itself: Done 2026-12-20 (cycle-in-site's [ADR-0015](https://github.com/rk-cycle-in/cycle-in-site/blob/main/docs/adr/0015-a-site-builds-with-this-repos-action-at-a-major-tag.md), Accepted)
*As someone with a cycle-in site, I want the template's fixes to reach my site without my doing
anything.*
- From the phone run (finding 11): copies of `cycle-in-site` never get its later fixes. "Use this
  template" copies it with no shared history, so Ryan's own site won't get #10.
- **What a copy holds today:** almost all of it is the template's: the build, its tests, CI, Renovate,
  Claude's skills, and the template's own ADRs and docs. Only `site.yaml` and `posts/` are the person's.
- **Chosen** (Ryan, 2026-12-20, of four ways): **the copy keeps only what's theirs.** A new site is
  `site.yaml`, `posts/` and one short workflow, which runs the builder from `cycle-in-site` at a
  version tag (`v1`). Fixes reach every site at its next build, and nobody does anything. A change
  that could break sites gets a new tag (`v2`), so it never arrives unasked.
- **Not chosen:** a fork with **Sync fork** (each person presses it, edits can conflict, and only
  one fork per account, so one site, against #16); cycle-in committing the changes with the key (it
  would need a key that can change workflows, beyond W11's Contents only); a scheduled job opening
  pull requests (one to read and merge each time).
- **To work out when it's built** (its own ADR, in `cycle-in-site`):
  1. How the builder is shared: a reusable workflow, or an action, and what it pins.
  2. Moving sites that exist, Ryan's included: once, by hand or with a guide, keeping `site.yaml`
     and `posts/`.
  3. Where the template's own development lives (tests, docs, ADRs), apart from what a site gets.
- **Quick starts:** O11's *Make your site's repo* follows, and says the site keeps itself up to date.
- **Decided 2026-12-20** (Ryan, from menus; cycle-in-site's ADR-0015): cycle-in-site is an **action**
  the site's workflow calls to build, and the site's own workflow deploys; sites use **`@v1`**; and
  cycle-in-site lives in **`rk-cycle-in`**, with a small `cycle-in-site-starter` template for new
  sites. **Moved the same day:** `rk-cycle-in/cycle-in-site`, and cycle-in's template link follows.
- **Built 2026-12-20:** the action (cycle-in-site #14), `v1` released with a tag rule (admins only),
  and `rk-cycle-in/cycle-in-site-starter`, proved live with its own Pages. O11 makes new sites from
  the starter and says the site keeps itself up to date (#150). **Ryan's site moved over** the same
  day (`RKhetlyr-Quests` #1): it holds only `site.yaml` and `posts/`, and builds on `@v1`. Later, if
  wanted: a guide for anyone else's older site.

### W17. A published post's details: its build, and the post: Built 2026-12-20 on `post-details`, passed by Ryan
*As someone who has just published, I want to see that it's on its way, and get to it once it's up.*
- Ryan, 2026-12-20, after publishing his first post with a key (*"worked great"*): *"in the success
  thing it should have a "more" or focus link where we could show a detail panel where people can
  easily go to the ci where the link shows up to pages after deployed or to the deployed post"*.
- **Details** beside *Published…*, and on each post in an item's *on your site* list, opens a panel:
  the post's address, its commit, and its build: **Building** with a link to watch it on GitHub
  (where the deploy step shows the address), then **Built and on your site**, or **didn't finish**
  with GitHub's reason.
- The build is found from the commit cycle-in made (`post-published`'s `commit`, W11) through
  GitHub's public API, with no key, since a site repo is public. It's asked again every 20 seconds,
  only while the panel is open and the build is going. A post committed by hand has no commit
  recorded, so its panel links to the site's builds instead.
- Ryan, 2026-12-20, with a screenshot of a run's page (the green tick, and *deploy to Pages* showing
  the address): that page is where **Watch it build** goes, and it's enough. The panel doesn't
  repeat its steps.

### W18. Share your site with a partner: Built 2026-12-20
*As Ryan, I want to keep one site with my partner, each of us posting to it from our own cycle-in.*
- From the phone run (finding 16). Ryan, 2026-12-17: *"say i want to work on a site with my wife or
  partner that could be another QuickStart"*.
- **What works today:** each person with their own cycle-in and own site. A shared site half works:
  add the partner as a collaborator and they paste the same address, but they can't make a key for it.
  GitHub's fine-grained keys reach only your own repos, or an organization's you belong to, never
  another person's. So they'd publish by hand.
- **The way that works for both** (since W16 a site is just settings and posts): the site lives in a
  free GitHub organization both people belong to. Each makes their own key for it, as W11 has it.
- **Organization only** (Ryan, 2026-12-20, after trying one in his own account): a partner can be a
  collaborator on a site in your account, but can't make a key for it, so they could never publish in
  one tap. New shared sites only; your own site stays where it is.
- **The plan, agreed 2026-12-20**
  ([ADR-0056](adr/0056-a-shared-site-lives-in-an-organization.md),
  [ADR-0057](adr/0057-a-partner-joins-a-shared-site-from-a-link.md)):
  - **Your side, *Share a site with someone*,** a quick start of its own in What next?:
    1. What it is: a new site in a free GitHub organization you both belong to. Each of you publishes in
       one tap with your own key, and each post is signed with its writer's name (W19).
    2. Make a free organization (GitHub's page), and type its name into cycle-in. It's in the address:
       `<org>.github.io/<site>`.
    3. Make the site from the starter, with GitHub's page opening on the organization as owner.
    4. Turn on Pages, then paste the repo's address and your name. It's added as another site (W20).
    5. Name it and start its first build, as O11 does.
    6. Your key for it, as O11's last step. If GitHub says it's waiting, the step says where to approve
       it: the organization's *Settings → Personal access tokens → Pending requests*.
    7. Invite your partner: the organization's People page, where an invite can go to an email
       address. Then **a ready-made message** with the links filled in, sent with **your phone's
       Share** (on a computer, a Copy button).
  - **Their side:** the message's link opens cycle-in at ***Join a shared site***, with the site already
    filled in. Three short steps: make a GitHub account and join the organization (from GitHub's
    invitation email), your name on posts, and your own key. Nothing about making a site.
  - **To check while building:** whether GitHub's new-repo page takes the owner from its link, and
    whether an organization asks its owner to approve their own key.
- **Built 2026-12-20** (journal 15). GitHub's docs say the new-repo page takes `owner` with the
  template's two fields, and the template step says what to pick if it doesn't. Whether an owner's own
  key needs approving is still to see on the first real one: the invite step says where to approve.
- **Fixed 2026-12-22** (journal 2026-12-22): an organization's members can only read its repos until
  its owner changes that, so a partner's key couldn't publish. The invite step now starts with
  *Member privileges → Base permissions → Write*. Settled from GitHub's docs: an owner's own key needs
  no approval, and a member's does.
- **Needs W19** so posts say who wrote them.

### W19. Each post says who wrote it: Built 2026-12-20
*As someone sharing a site, I want each post to carry its own author.*
- Today every page is signed with `site.yaml`'s one `author`.
- **Your name in cycle-in**, kept in your log so every device knows it, goes into each post as
  `author`. The site shows it on the post, in its feeds, and on a page per author, and falls back to
  `site.yaml`'s for posts without one.
- **Changes the post format** (cycle-in-site's ADR-0012: a versioned header), so it needs its own ADR
  there. With W16, every site on `v1` gets it at once, and must still build older posts.
- **Built 2026-12-20,** Ryan's choices from menus: `format: 2` adds an optional `author`
  (cycle-in-site's ADR-0016, released as `v1.1.0`); cycle-in writes it **only once you've set your
  name**, which sits **with your site's settings** (O11's address step) and rides on `site-set`
  ([ADR-0054](adr/0054-your-name-for-posts-rides-on-the-site-set-event.md)). It shows in the
  **byline and feed entries**; a page per author waits for a later story.

### W20. More than one site in one cycle-in: Built 2026-12-20
*As someone with a site of my own and one shared, I want to publish to either from one cycle-in.*
- Today there's one site (`site-set`, the last one wins).
- **Each site is named** in the log, with its own address, and each device's key is per site (W11
  already keeps a key with the repo it was saved for). The publish form asks which site, defaulting to
  the last one used for that item.
- Posts already record their folder. They'd record their site too, so W17's details and each item's
  *on your site* list know where each one lives.
- **Order:** W19, then W20, then W18's quick start, which uses both.
- **Shaped 2026-12-20,** Ryan's choices from menus: add one by running **Start your public site
  again**; a **choice in the publish form**, starting on the site the item last went to; each site
  is called by **its repo's name**. The log's shape is
  [ADR-0055](adr/0055-more-than-one-site-each-in-a-slot-of-the-site-set-event.md).
- **Built 2026-12-20** (journal 14): Start your public site, with a site, asks *Change …* or *Add
  another site*; the publish form's **Site** choice shows only with two or more; each post records
  its site, and lists say which; this device keeps a key per site.

## Epic J: just for me

### J1. A private place to ponder, behind a PIN: Proposed 2026-12-19, an idea to think through
*As Ryan, I want somewhere in cycle-in for private things I'm turning over, out of sight and locked.*
- Ryan, 2026-12-19: *"a place for private things to ponder - hidden in a settings menu and protected
  by pin"*.
- **Out of sight:** opened from a settings menu, and never hinted at on the board, in History, in
  the balance or in What next?. There's no settings menu yet, so this brings one.
- **Locked:** it asks for the PIN each time it's opened.
- **To decide before building** (its own ADR):
  1. **What the PIN protects against.** A PIN that only hides a screen keeps out someone holding the
     phone, but the words would still be readable in a backup file and in the browser's storage.
     Encrypting them covers those too, but a short PIN can be guessed by trying them all on a copied
     file, so that would want a longer passphrase.
  2. **A forgotten PIN.** If the words are encrypted, nobody can get them back.
  3. **Backups and other devices:** whether they're included, and whether a file's being there gives
     the place away.
  4. **Deleting for good.** The log never forgets (ADR-0051 keeps a deleted post's words), which
     seems wrong here, so these probably live outside the log.
  5. **What a thing to ponder is:** a note, or something that comes back around to be looked at again,
     as items do.
  6. **How long it stays open,** such as locking when another app is in front.
- **Related:** W10's saved posts can be just for you, but aren't locked. W15's own address matters here
  too: until then the account's other sites can read cycle-in's storage.
- **Quick starts:** none, since it's hidden.

### J2. Mark things private, for a demo mode and for imports: demo mode Done 2026-12-24, #184; imports still Proposed ([ADR-0080](adr/0080-whats-private-is-marked-in-the-log-and-covers-what-goes-with-it.md), [ADR-0081](adr/0081-demo-mode-filters-the-log-before-anything-reads-it.md), both Accepted)
*As Ryan, I want to mark what's private, so I can show someone cycle-in, or bring my log to another
device, without it.*
- Ryan, 2026-12-19: *"a private setting for items / categories photos and backgrounds so a demo mode
  could be switched on or imports could be set to only bring in or show non-private elements"*.
- **Private** can be set on an item, a category, a photo or a background. A private category covers
  everything under it.
- **Demo mode,** switched on for this device, shows only what isn't private, everywhere: the board,
  History, the balance, focus pages, posts and backgrounds.
- **Importing** can bring in only what isn't private, or bring in everything and show only that.
- **Decided for demo mode** (ADR-0080, ADR-0081): 1, private time is left out of the totals; 2, it says it's
  on, with no PIN; 5 and 6. **Still to decide, for imports:** 3 and 4. The list as it was:
  1. **Totals in demo mode.** Leaving private time out of the balance and History's chart keeps it
     hidden but changes the numbers; keeping it in gives away that something's there.
  2. **Whether demo mode says it's on.** A sign stops Ryan logging into a half-hidden board by mistake,
     but tells the person watching. Also whether leaving it needs J1's PIN.
  3. **A filtered import still starts from a full file.** Where the file itself is going to someone
     else, the backup has to leave the private things out when it's made. That may be a third choice.
  4. **Importing the rest later.** A device that skipped private things shouldn't make a backup that
     looks complete.
  5. **What counts as part of a private item:** its check-ins, notes, saved posts, tags and renames,
     all of which can name it. Published posts are public already.
  6. **Where the marks live.** In the log, they reach every device, as a category's label does; a
     background's would go in the photos backup.
- **Related:** J1 is for things that are always locked away; this is for ordinary things hidden some of
  the time. Marking hides, and doesn't encrypt.
- **Quick starts:** O10 (another device) would mention the import choice.

## Epic G: let people in
Ryan, 2026-12-24: *"I think we're ready to start streaming sessions and creating a community for
contemplation and review"*, on Twitch, published to YouTube, with a Discord server for discussion. This
brings D6's Discord group forward; its index of shared efforts still waits for D1–D3.

**Nothing is decided on Discord or on a stream.** Talk there is hard to find later, so an idea worth
keeping becomes a GitHub Discussion, then a story or a Proposed ADR, open for comments about a week,
then Ryan decides.

**Everything to do before going live is in one list: [GOING-LIVE.md](GOING-LIVE.md).**

### G1. Ready for company: started 2026-12-24, #184; what's left is in [the go-live list](GOING-LIVE.md)
*As someone who finds cycle-in, I want to know how to help, and what's expected of me.*
- Contributing guide, security policy, issue forms and a pull request template (done).
- A code of conduct, once cycle-in has a contact address.
- **On GitHub (Ryan):** private vulnerability reporting, Discussions, and topics on the repo.
- Demo mode (J2), so Ryan's own cycle-in can be on a stream.

### G2. Rehearse, then a soft launch: Proposed 2026-12-24
- One unlisted recording, watched back for anything private.
- Discord opens to a few people Ryan knows: rules, announcements, general, help, ideas. Moderators need
  two-factor sign-in, and there's a second person to take a report about Ryan.
- Weekly streams for four weeks, building one week and discussing the next. Recorded on Ryan's own
  machine, since Twitch deletes past streams, then edited for YouTube with links to the story or ADR.
- Anyone joining by voice is told first that it's recorded and published.
- Sharing (S2) isn't promoted until a partner's own key has worked.

### G3. Open up: Proposed 2026-12-24, after G2 and W9
- The splash page (W9), a few issues labelled *good first issue*, then an announcement.

### G4. Releases: Proposed 2026-12-24
- Every merge still deploys. Every couple of weeks, a `v0.x` tag and a GitHub release say what changed
  in a few plain lines, so a fork can choose where to update to.
- **`v1.0.0`** when a few strangers have got through the QuickStart unaided, and sharing has worked for
  a second pair of people.

## Epic S: shared with someone else

### S1. Hand someone a list of chores, like when they're house sitting: Built 2026-12-22 ([journal](journal/2026-12-22-9-s1-handing-over-a-list.md))
*As Ryan, I want to hand someone the house's chores as a list in their own cycle-in, with nothing for them to
sign up for, and an easy way to share it properly later.*
- Ryan, 2026-12-20: *"shared cycle ins for chores like when someone is house sitting"*.
- Ryan, 2026-12-22: *"This should just be their own cycle-in with one category populated by my chore list - so
  after i hand it to them, it's up to them to maintain it - unless we do a shared repo"*. What they do comes
  back only through a shared repo; otherwise, nothing.
- **The plan** ([ADR-0061](adr/0061-a-list-is-handed-over-in-a-link.md)):
  1. *Hand over this list…* on a category's page: what's in it, who can read a link, and a message to share
     or copy.
  2. Their side: the link shows the list and asks, then adds it to their own cycle-in, new or not.
  3. Moving to a shared repo: S2's invitation as it is, since each item keeps its id.
- **A how-to for each chore,** like *two scoops, morning*. Ryan wants it but *"the how-to might be expensive"*,
  so it's S4, after this.

### S2. Share chores or items with your partner, privately: Built 2026-12-22, a partner's own key still to try
*As Ryan, I want my partner and me to share some chores or items in cycle-in, without posting them on
a public site.*
- Ryan, 2026-12-20: *"S2 maybe is sharing chores or items with my partner without having to post them
  on a public website"*.
- **Unlike W18's shared site,** nothing is public. Unlike S1, it's ongoing between two people who
  both use cycle-in, not a hand-over to a sitter.
- **Shares S1's questions**, so they may be shaped together: what's shared (a category or chosen
  items, never the rest), how each side hears of the other's check-ins (a file sent back and forth,
  or a private repo in an organization both belong to with a key each, as W18 set up, or live sync,
  which is Epic H), and whose name is on each check-in.
- **Must keep O15's promise:** whatever leaves the device for a partner is only what was chosen to
  share, and the page says where it goes.
- **The plan, shaped 2026-12-22** ([ADR-0058](adr/0058-shared-items-sync-through-a-private-repo.md),
  [ADR-0059](adr/0059-a-shared-item-is-done-for-everyone-who-has-it.md)), in three parts, each its
  own PR:
  1. **What sharing means, in the core** (built 2026-12-22, [journal](journal/2026-12-22-3-s2-part-1-the-core.md)): the shared events, whose check-in is whose, done for both, and
     other people's minutes kept out of the balance. Property tests: two logs that exchange events in
     any order agree on the item, and nothing about an unshared item is ever in what's sent.
  2. **Syncing** (built 2026-12-22, [journal](journal/2026-12-22-4-s2-part-2-syncing.md); works on real GitHub with Ryan's own key): the private repo, one file per device, the check that it's private, Sync, and waiting
     while offline. *Where your things are kept* names it.
  3. **The screens** (built 2026-12-22, [journal](journal/2026-12-22-5-s2-part-3-screens.md)): Share on an item's page, accepting one, names in History, and a quick start for
     each side, reusing W18's organization and message.
- **To try early in part 2:** one real private repo with two keys, since the tests' GitHub is a
  stand-in and hid W18's write-access gap.

### S3. Share a whole category in one go: Built 2026-12-22
*As Ryan, I want to share everything in a category at once, so I don't have to share its items one by
one.*
- Ryan, 2026-12-22, after trying S2 with an item in *Get biscuits*: "Yes, add it as a story", from a menu.
- **What S2 has:** items are shared one by one, and a category's name is never sent (ADR-0059).
- **Decided 2026-12-22** ([ADR-0060](adr/0060-a-category-can-be-shared-as-a-whole.md)): items added
  later are shared, and the form says so; the category's name goes as a suggestion; one yes takes all of it.
- **Built 2026-12-22** ([journal](journal/2026-12-22-7-s3-a-whole-category.md)): Share on a category's page, the
  warning wherever an item is added or moved, and one card on the Sharing page for the whole category.

### S4. A how-to on an item: Built 2026-12-22 ([journal](journal/2026-12-22-12-s4-how-to.md))
*As Ryan, I want to write a few words on how a chore is done, so whoever does it knows.*
- From shaping S1: like *two scoops, morning*. Ryan, on who sees it: anyone the item is given to.
- **The plan** ([ADR-0063](adr/0063-an-items-how-to-goes-with-it.md)): the how-to on an item's page and
  in its ⋯ menu; then in handed-over lists (S1) and shared items (S2, S3), with each screen showing it before it
  goes.

## Epic H: beyond a static site, hosted or an app
Ryan, 2026-12-16: *"maybe add 'reminders that push when phone is locked' to future iteration - maybe a
version that isn't a static site - either hosted or an app - i bet we come across a few of these that
can only be implemented when not GitHub pages"*. cycle-in is a static GitHub Pages site with its data on
the device, and that's deliberate (ADR-0043: no API of our own). Some wanted things can't be done that
way. This epic collects them, so that when there are enough, one decision about a hosted version or an
app serves them all, rather than each growing its own server.

Already waiting on this, from other epics:
- **K3. Backups that need no tap:** "the first thing cycle-in runs on a server".
- **O4. A helper that understands plain answers:** needs a key-holding proxy hosted elsewhere.
- **B4. A reminder for due items:** its open question is whether foreground reminders are enough.

### H1. Reminders that arrive while the phone is locked: Proposed 2026-12-16, later
*As someone who forgets, I want my phone to remind me when something is due, even when cycle-in isn't
open.*
- ADR-0005's reminders only sound while cycle-in is open. A static site has no server to push from, and
  the browser APIs that wake a closed web app are experimental and Android-only.
- Two ways to get there, to weigh when this starts: **a hosted version** (a push service sends Web Push
  to the installed web app) or **an app** (a native or wrapped app schedules local notifications on the
  phone itself, needing no server).
- An app that schedules its own notifications keeps data on the device. A push service is the first
  time a reminder schedule leaves it. Either way it needs its own ADRs before any work.
- It uses the same reminder settings as ADR-0005 (the sound per item), so turning it on changes how a
  reminder arrives, not what it says.

**Order:** after B4 ships foreground reminders, and whenever enough of this epic is wanted to decide
between hosted and app.
