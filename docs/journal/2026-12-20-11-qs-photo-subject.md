# 2026-12-20 (11): the QuickStart asks where the subject is (UAT #17)

From the phone run: a photo uploaded in the QuickStart never asked where its subject is, though one
added from Background… does, so it was cropped around the middle.

- A new walkthrough step, `bg-subject`, comes after an upload or a search result, and not after an
  example, whose subject is already set (story M3). **Done** and **Skip** both go on to the welcome;
  Skip puts the subject back in the centre first. Back returns to it with the subject as left.
- **One picker.** The QuickStart shows the same picker as Background…, from the backdrop
  (`subjectHtml`, `pickSubject`, `nudgeSubject`, for the photo just added). Tapping and the arrow keys
  work as they do there, and the focus stays on the photo between moves.
- A test failure on the way was the test's fault: Skip saves before moving on, so for a moment both
  screens' headings were in the card, and Playwright's strict mode failed at once instead of waiting.
  The test now waits for the welcome's own heading. 45 runs (3 projects × 3 repeats) pass.

**Next:** Ryan tries it in a fresh browser (upload a photo on the first step).
