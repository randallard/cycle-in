# ADR-0050: An unfinished post is kept on this device, until it's published or cancelled
- Status: Accepted
- Date: 2026-12-19
- Deciders: Ryan (*"when I came back it refreshed the page and my post preview was closed"*); drafted
  by Claude; accepted by Ryan
  2026-12-19

## Context
A post being written lived only in the page's memory. Phones drop pages while another app is in
front, and publishing sends you to GitHub and back (ADR-0042), so the post was lost just when it was
needed. Once committed there, cycle-in also had no folder left to record.

## Decision
- **The post being written is kept on this device as it's typed:** its text in `localStorage`, its
  photos (already cleaned, W3) in a small IndexedDB database of their own, `cycle-in-post-photos`.
- **A previewed post comes back with the same folder and date,** since it may already be on GitHub.
- **There's one at a time.** Starting another asks whether to continue the first or discard it.
- **It goes when it's recorded, cancelled or discarded.** It's never in the event log or a backup.

## Alternatives considered
- **Wait for W10,** posts saved on purpose, in the log. That's a choice to keep one; this only keeps
  what's on the screen from being lost, and W10 can build on it.
- **Write each change to the log:** it only ever grows, and half-typed text would be in every backup.
- **Photos in the backgrounds' database (ADR-0031):** they'd show as backgrounds.

## Consequences
- An unfinished post doesn't move to another device.
- Clearing the browser's data removes it, like everything else not backed up.
