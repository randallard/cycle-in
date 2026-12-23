# 2026-12-22 (14): the design pass, the QuickStart

Ryan: *"the quick start isn't clear about skill and task and category what's being entered"*.

Walked as someone new, it used four words for two things (ADR-0065), and took nine screens to put one thing on the
list, one of them asking its name a second time. How it all fitted together came last.

## Now

- **Three questions, the same as Add item's:** what's one thing you want to keep up with, how often, what's it part of.
  They're the same form parts (`itemform.ts`).
- **The entry is under every question,** filling in as it's answered.
- **Add it** adds it (ADR-0064). Then *That's all for now* or *Add another*, which starts in the same category.
- **A YouTube video** is a small link on the first question, Ryan's choice. It asks for the link, a name (it was always
  *Video practice*) and which part.
- **Starting an effort** (O9) uses the same questions, without what it's part of.
- **The first screen says what cycle-in is for:** *It keeps up with the things you do, and shows what's due.* It asked for
  a background photo before saying.

`core/quickstart.ts` lost ten steps and its plan of everything at the end. A property test walks it 500 ways and checks
that what's in the log is what it says it added, once each.

## Gone, on purpose

The skill question, *One time or in parts?*, and the review screen. ADR-0065 says where each went.
