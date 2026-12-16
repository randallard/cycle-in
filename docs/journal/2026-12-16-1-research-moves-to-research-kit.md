# 2026-12-16 (1): research moves to research-kit, and R1 is withdrawn

Research on an effort no longer happens in the app. kiss-ai's research track (journal 2026-12-14
and 12-15 in `work/kiss-ai`) replaced cycle-in's R1, the in-app research notebook, with
[research-kit](https://github.com/randallard/research-kit): a template for one repo and public
site per research effort, worked through with an AI research partner. It went public on
2026-12-16, with its first topic site, research-flexibility.

## What changed here

- **Stories:** R1 and R2 are Withdrawn, with a note at the top of Epic R saying where research
  went and why. R3 to R5 stand. They'll read an effort's research from its site's
  `research.json` once kiss-ai's step 9 ties the two together.
- **README:** a "Research an effort" section pointing to research-kit's walkthrough, whose
  section 0 shows how cycle-in, cycle-in-site and research sites fit, and the path between them
  (research-kit ADR-0019: the walkthrough lives there, cycle-in links to it). The status lines no
  longer promise an in-app notebook.
- **R1's code and ADR-0040** were never committed. They're in the stash `R1 research notebook +
  2026-12-14 docs (uncommitted)`, on branch `r1-research-notebook`. Nothing to supersede; drop
  the stash once nothing in it is wanted.

## Still to do in the app

- **O9's "Research it first"** (start an effort) should link to the walkthrough instead of
  waiting for R1.
- **Reading `research.json`:** the skills and tasks a research site proposes, shown under their
  effort (kiss-ai step 9).
