# ADR-0045: A plain Done after Start logs the time since it
- Status: Accepted
- Date: 2026-12-17
- Deciders: Ryan (phone run, 2026-12-17: *"plain done. If there's something started, I want it to
  … just add an end to that I just started"*)
- Supersedes: [ADR-0028](0028-a-done-logs-time-five-minutes-unless-chosen-or-already-logged.md)'s
  plain-Done rule only; its other decisions stand

## Context
ADR-0028 has a plain Done log `doneMinutes` (5) unless the item already has minutes that day, and
puts "since Start" in the menu beside Done. On his phone Ryan pressed Start on "Take Beatrice around
the property", came back 35 minutes later and pressed Done: it logged 5m. To get the 35 minutes he'd
have had to know to open `Done ▾`. Start says "I'm starting this now"; the Done that follows means
"and now I've finished", so its time is the time between.

## Decision
- **A plain Done with an open Start logs the minutes since that Start**, the same number "since
  Start" in the menu offers: an explicit Start today, with no Done or log for the item after it, at
  most `sinceStartCapMinutes` (3 hours) ago, at least 1 minute.
- It logs them **whatever else is logged that day**. An open Start has nothing logged after it, so
  this can't count the same time twice. Earlier logs that day were for earlier sessions.
- **With no open Start, ADR-0028's rule is unchanged:** `doneMinutes`, unless minutes are already
  logged that day.
- A Start older than the cap is treated as no Start: a plain Done logs `doneMinutes` (or nothing),
  and the menu's other choices are there for the real time.
- The status line says which it was: *"marked … done · 35m since Start to farm"*.
- The rule stays in `core/donetime.ts`: `plainDoneMinutes` takes the since-Start minutes as an
  optional argument.

## Alternatives considered
- **Keep 5m and make "since Start" more visible.** Still needs a second tap for the common case.
- **Ask every time after a Start.** A dialog on every Done; the menu already exists for choosing.
- **No cap for a plain Done.** A Start left running overnight would log hours from one tap.

## Consequences
- Start → Done now counts the real time; the balance bar and totals reflect it.
- Start → Log time… → Done is unchanged: the log closes the Start, so the Done adds nothing.
- Past data is unchanged.
