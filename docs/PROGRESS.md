# Progress & Status

_Last updated: 2026-12-25_

## Status / next

**Standards:** last compliance review 2026-12-16: mostly compliant, 4 gaps (ADRs 1026–1035 not copied in; stance review 46 days old; no ADR answering ADR-1019 now that it calls Openverse; PROGRESS date line) ([note](compliance/2026-12-16.md))

**Pick up here (2026-12-25).** **Next: Epic A, a helper you can ask** ([stories](stories.md), [journal](journal/2026-12-25-2-a-helper-with-your-own-key.md)). A1, one screen for what's proposed, is built and passed by Ryan ([journal](journal/2026-12-25-4-a1-pick-and-change.md)). **Next:** A3 on Ryan's own key, then a free sample at $5 a month (A6). W9's about page is live (#186), and sites' credit points at it (cycle-in-site `v1.2.1`). A trial of reminders by push runs from the branch `push-trial`, whose own PROGRESS has the detail. After that, the list below.

**Before that (2026-12-24).** What's merged is live at https://rk-cycle-in.github.io/cycle-in/. **J2's demo mode** and the contributor files are built and passed by Ryan ([journal](journal/2026-12-24-1-demo-mode-and-letting-people-in.md)), merged (#184) and live. ADR-0080 and ADR-0081 are Accepted. Nothing is half done. **Next: the [go-live list](GOING-LIVE.md),** for streaming and Discord (Epic G in the [stories](stories.md)). First on it is a contact address for cycle-in, which the code of conduct waits for. Soonest: Ryan turns on private vulnerability reporting, since the link in `SECURITY.md` doesn't work until then. Still to see: on Ryan's iPhone, that the page behind Background… stays put (tested in Chromium only). The marks Ryan made on the test copy aren't on the live one, which keeps its own data.

**Before that (2026-12-23).** The design pass has covered every group of screens in cycle-in. Its journals and PRs are under *The design pass*, below.

1. **Next: bring Ryan's partner in to private sharing** (S2, [ADR-0058](adr/0058-shared-items-sync-through-a-private-repo.md)). Ryan sets it up on the [Sharing page](https://rk-cycle-in.github.io/cycle-in/#sharing), sends the message from step 3, and approves the partner's key on GitHub. Two things are untried: a partner's own key, and whether **Open Pending requests** opens the right page. Fix whatever stops either of them.
2. ~~**The published site's look,** in `cycle-in-site`~~: done 2026-12-23. It has cycle-in's look without water.css, posts as a dated log, one Follow page and one share row (its ADRs 0017–0019). Merged as cycle-in-site #19 and #20, **released as `v1.2.0`** with `v1` moved, and the starter's site rebuilt on it ([its journal](https://github.com/rk-cycle-in/cycle-in-site/blob/main/docs/journal/2026-12-23-1-design-pass.md)).
3. **Research:** cycle-in links to an effort's research ([ADR-0068](adr/0068-an-effort-links-to-its-research.md)). Reading its `research.json`, to offer the skills and tasks, waits until a research effort reaches a decision. The first one, research-flexibility, waits on Ryan's four answers.

Waiting for Ryan (from the move on 2026-12-20, not confirmed done):
- Import each device's two backup files at the new address, check them, then press **Clear this copy…** at the old one.
- Turn Renovate on for the `rk-cycle-in` organization (https://github.com/apps/renovate). It has opened no PR here since 2026-12-19, so it's probably still off.
- On each other machine: `git remote set-url origin git@github.com:rk-cycle-in/cycle-in.git`. Done on tenx. **Never make a new `cycle-in` repo on the `randallard` account:** it would end the redirects and take over the old address.
- The private repo Ryan tested sharing with, and its keys, can be deleted if they're no longer wanted.

On tenx, the work is in the worktree `~/Development/cycle-in-wt-filter`, and `~/Development/cycle-in` is on `main`. Five older worktrees (`cycle-in-wt-fixes`, `-h13`, `-o11`, `-site`, `-w11`) are clean and fully merged, so they can go.

_Everything from here down is history. Where it says "next", the list above is what counts._

**Where things stood (2026-12-14).** On main: Epic M (photos, #89), Epic K's K1 and K2 (backups, #90), Epic W's W4 (the site, in cycle-in-site, #92), and Epic O's core QuickStart with its backup step (O7, #93) and What next? with start an effort and another device (O8–O10, #94). W1 and O11 (start your public site, #95). W2, publish a post (#96, ADR-0042 accepted). W3, photos in a post (#97). W5, share links, in cycle-in-site (its #5, auto-merge on; its ADR-0013 Proposed). Built but not committed: R1, the research notebook, in a stash (`R1 research notebook + 2026-12-14 docs (uncommitted)`), to be discussed with Ryan. Ryan accepted 0031, 0032 and 0041 on 2026-12-14 (0041 supersedes 0024); 0040 (R1, in the stash) stays Proposed for the R1 discussion. W6's first step, email by category as a Feedrabbit link (cycle-in-site #7, its ADR-0014 accepted); Ryan chose no sending service over Buttondown's $18 a month. O13, publish your first post, a new quick start (#101). Next: a first real post in Ryan's own copy of the site (O13 walks it), R1's discussion, then R2 and O12. The `e2e/backup.e2e.ts` flake is fixed (#105, 2026-12-16): the store's `append` now resolves when its transaction commits, so a reload can't lose the write ([journal](journal/2026-12-16-2-backup-e2e-race.md)). Open question to come back to (Ryan, 2026-12-14): the pasted site address and its path, e.g. a `<owner>.github.io` repo served at the root. Ryan's own posts go in his own copy of the template; `cycle-in-site` stays clean. ADR numbers: this session (work-71) has 0040–0044 (0042 used), 7561 released 0036–0039; journals for 2026-12-14 are numbered from 1.

**Where things stood (2026-12-20).** **cycle-in has moved:** it's at https://rk-cycle-in.github.io/cycle-in/, its repo is [rk-cycle-in/cycle-in](https://github.com/rk-cycle-in/cycle-in), and the old address has a copy that walks the move ([journal](journal/2026-12-20-5-the-move.md), W15, [ADR-0053](adr/0053-cycle-in-moves-to-an-address-of-its-own.md)). What that left for Ryan is in the list above.

Then, in order:
1. ~~The rest of W15~~, merged 2026-12-20 (#140) ([journal](journal/2026-12-20-6-import-from-the-welcome.md)): an empty cycle-in offers importing a backup beside starting fresh.
2. W11, in this order (Ryan, 2026-12-20): **share the files** with no key (built on `share-the-files`, [journal](journal/2026-12-20-7-w11-share-the-files.md)), then adding a key and publishing with it (built on the same branch, [journal](journal/2026-12-20-8-w11-a-key-and-one-tap.md)); both passed by Ryan and merged 2026-12-20 (#141). Then the quick starts, O11's last step and O13 (built on `quick-starts-key`, passed by Ryan, merged (#142), [journal](journal/2026-12-20-9-w11-quick-starts.md)). Then then the quick starts. The key part includes its check that a key isn't saved at the same address as the person's public site.

**Now (2026-12-19).**
- **Merged and deployed 2026-12-19:** posts from anything in History, a history on each focus page, and an unfinished post kept on the device (#131; W12, T8, W13).
- **Merged and deployed 2026-12-19:** the site quick start and the quick starts list before a first item (#129), tried with a real new site, `Test-site-2`; and an Android phone in the e2e suite, with the backup help page's code block (#130, ADR-0044, Accepted).
- **Merged and deployed 2026-12-18:** T7 (#124), O14 (#125), findings 28 to 31 and 33 (#126), and M6, no white screen before the photo (#128).
- **Merged and deployed 2026-12-19:** W10, save a post for later, or just for me (#132, [ADR-0051](adr/0051-a-saved-post-is-in-the-log-and-its-photos-in-the-photos-backup.md)).
- **Merged and deployed 2026-12-19:** W14, every saved post from a link on the board, and a tap on a row opens it (#133).
- **Next: W11,** publish in one tap (story W11, [ADR-0046](adr/0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md), both Accepted). Two things come first:
  1. A content security policy ([ADR-0052](adr/0052-the-page-carries-a-content-security-policy.md), Accepted): **merged and live (#134).**
  2. W15, an address of its own ([ADR-0053](adr/0053-cycle-in-moves-to-an-address-of-its-own.md), Accepted), so the account's other sites can't read the log or a key. Steps above.

  After W11, the queue is in [the UAT notes](uat/2026-12-17-phone-run.md#the-queue-easiest-first). New ideas, not in the queue yet ([stories](stories.md)): J1, a private place to ponder, behind a PIN; J2, marking things private, for a demo mode and for imports. S1, a shared cycle-in for chores, like when someone's house sitting (how the sitter's check-ins get back is open).
- **Dependencies** (2026-12-20, [journal](journal/2026-12-20-10-fast-check-5.md)): fast-check v5 merged (#144, replacing #116); #41 (sbom-action) merged.
- **UAT #11 has a story** (2026-12-20): W16, a site gets the template's later fixes by itself. Ryan chose: a copy keeps only `site.yaml`, `posts/` and one workflow, which builds with `cycle-in-site`'s builder at a version tag. Proposed; built in cycle-in-site, with its own ADR.
- **W16 done** (2026-12-20, cycle-in-site's ADR-0015 and journals 2–5): cycle-in-site moved to `rk-cycle-in` and is an action at `v1` (protected); new sites start from `rk-cycle-in/cycle-in-site-starter` (#150); Ryan's site moved over and builds on `@v1`.
- **W19 built** (2026-12-20, [journal](journal/2026-12-20-13-w19-your-name-on-posts.md)): cycle-in-site reads `format: 2` with a post's own author (its ADR-0016, released as `v1.1.0`, `v1` moved). In cycle-in, your name on posts sits beside the site's address, rides on `site-set` ([ADR-0054](adr/0054-your-name-for-posts-rides-on-the-site-set-event.md), accepted), and makes posts format 2. Merged (#153). **Next:** W20, then W18.
- **W20 built** (2026-12-20, [journal](journal/2026-12-20-14-w20-more-than-one-site.md), [ADR-0055](adr/0055-more-than-one-site-each-in-a-slot-of-the-site-set-event.md)): more than one site, added from Start your public site again, picked in the publish form, a key per site. Merged (#154). 
- **W18 built** (2026-12-20, [journal](journal/2026-12-20-15-w18-share-a-site.md), ADR-0056 and ADR-0057): *Share a site with someone* (an organization, the site in it, your key, then a message for your partner) and *Join a shared site*, opened by the message's `?join=` link. Passed by Ryan on his phone (after four fixes: a public template link, the quick start keeping its place, a way back to the message, and the message wrapping), merged (#156). **Next:** try it for real with his partner.
- **Saved posts keep their site** (2026-12-20, [journal](journal/2026-12-20-16-w20-saved-posts-keep-their-site.md)): W20's gap closed. Merged (#157).
- **O15 built** (2026-12-22, [journal](journal/2026-12-20-17-o15-where-its-kept.md)): *Where your things are kept*, a page linked from the QuickStart and the footers. Merged (#159).
- **W18 fix: a partner can publish** (2026-12-22, [journal](journal/2026-12-22-1-w18-members-can-write.md)): the invite step has the owner give members Write. Merged (#160).
- **S2 shaped: private sharing with a partner** (2026-12-22, [journal](journal/2026-12-22-2-s2-plan.md)): ADR-0058 and ADR-0059, Accepted (#161).
- **S2 part 1 built: what sharing means, in the core** (2026-12-22, [journal](journal/2026-12-22-3-s2-part-1-the-core.md)): `src/core/shared.ts`, nothing visible yet. Merged (#162).
- **S2 part 2 built: syncing through a private repo** (2026-12-22, [journal](journal/2026-12-22-4-s2-part-2-syncing.md)): a Sharing page at `#sharing`, not linked yet. Merged (#163). Ryan tried it between two browsers on a real private repo and it works.
- **S2 part 3 built: the screens** (2026-12-22, [journal](journal/2026-12-22-5-s2-part-3-screens.md)): the quick start *Share items with someone, privately*, an invitation by link, Share on an item's page, and what others did in History. Merged (#164), and live. **Still to see:** a real partner's own key, approved by Ryan. **Next:** S3, sharing a whole category: built to ADR-0060 ([journal](journal/2026-12-22-7-s3-a-whole-category.md)), merged (#166). **Then** S1, handing someone a list: built to ADR-0061 ([journal](journal/2026-12-22-9-s1-handing-over-a-list.md)), merged (#168). **Next:** ADR-0062 (B6, days for a weekly item) and ADR-0063 (S4, a how-to on an item) are Accepted (#169). B6 is built ([journal](journal/2026-12-22-11-b6-days.md)), merged (#170). S4 is built ([journal](journal/2026-12-22-12-s4-how-to.md)), merged (#171). **After that:** bring Ryan's partner in (their own key is the one part of sharing nobody has tried) ([stories](stories.md)).
- **The design pass** (2026-12-22, Ryan: every story easy to get right, and good looking), shared by two sessions. **Add item and How often** ([journal](journal/2026-12-22-13-design-add-item.md)): merged (#172). **The QuickStart** ([journal](journal/2026-12-22-14-design-quickstart.md), ADR-0064 and ADR-0065): merged (#173). **The board** ([journal](journal/2026-12-23-1-design-board.md), ADR-0066 and ADR-0067): merged (#176). **A category's page** ([journal](journal/2026-12-23-2-design-category.md)): merged (#178). **History:** merged (#174). **Sharing and handing over** ([journal](journal/2026-12-23-3-design-sharing.md)): merged (#179). **An item's page** ([journal](journal/2026-12-23-40-design-pass-item-page.md), ADR-0071): merged (#175). **Backups and backgrounds** ([journal](journal/2026-12-23-41-design-pass-backups-backgrounds.md)): merged (#177). **The way in to research** ([journal](journal/2026-12-23-4-research-an-effort.md), ADR-0068): merged (#180), with research-kit's new first page and walkthrough (randallard/research-kit#5). **Posts and your site** ([journal](journal/2026-12-23-42-design-pass-posts.md)): merged (#181). **That's every group of screens in cycle-in.** The published site's own look, in cycle-in-site: another session has it (Ryan, 2026-12-23). **Next:** bring Ryan's partner in to private sharing, whose own key nobody has tried, and fix what stops either of them. research-flexibility keeps its old look until its research is picked up again (Ryan: leave it for now).
- **UAT #17 built** (2026-12-20, `qs-photo-subject`, passed by Ryan, merged (#146), [journal](journal/2026-12-20-11-qs-photo-subject.md)): the QuickStart asks where an uploaded or found photo's subject is, with Skip.
- **W11 used for real** (Ryan, 2026-12-20): a post published with a key, *"worked great"*. From it, **W17**, a post's details (its build and the post), built on `post-details`, passed by Ryan, merged (#147) ([journal](journal/2026-12-20-12-post-details.md)).

**2026-12-19 (5): W11, what protects the key** ([journal](journal/2026-12-19-5-w11-what-protects-the-key.md), [ADR-0052](adr/0052-the-page-carries-a-content-security-policy.md) Accepted, [ADR-0053](adr/0053-cycle-in-moves-to-an-address-of-its-own.md) Accepted), merged as #134. **Next:** the pick-up list above.

**2026-12-19 (4): W10, save a post for later, or just for me** ([journal](journal/2026-12-19-4-w10-saved-posts.md), [ADR-0051](adr/0051-a-saved-post-is-in-the-log-and-its-photos-in-the-photos-backup.md)), on `saved-posts`, passed by Ryan (#132). W14, all of them from the board (#133). **Next:** W11 (publish in one tap).

**2026-12-19 (3): posts from History, and a history on each focus page** ([journal](journal/2026-12-19-3-posts-from-history-and-focus-history.md), [ADR-0049](adr/0049-a-post-can-be-about-a-category.md), Accepted), on `posts-from-history`, passed by Ryan. An unfinished post is kept on the device too ([ADR-0050](adr/0050-an-unfinished-post-is-kept-on-this-device-only.md)). **Next:** W10 (its ADR first).

**2026-12-18 (7): the quick starts before there's a first item** ([journal](journal/2026-12-18-7-quick-starts-on-an-empty-board.md)), on `o11-edit-check-edit`, passed by Ryan. An empty board shows What next?, and the welcome has Show me the quick starts. **Next:** W10 (its ADR first).

**2026-12-18 (6): O11, start the first build** ([journal](journal/2026-12-18-6-o11-start-the-first-build.md)), same branch, passed by Ryan. A new site whose owner keeps the repo defaults has no commit to start a build, so Your site is on its way links to Run workflow. cycle-in-site's side is merged (its #11).  Tried with a real new site, 2026-12-19 ([journal](journal/2026-12-19-1-a-real-new-site.md)).

**2026-12-18 (5): M6 built, no white screen before the photo** ([journal](journal/2026-12-18-5-m6-no-white-screen.md)), on `m6-no-white-screen`, passed by Ryan, PR opened with auto-merge. **Next:** queue item 6, W10 (its ADR first).

**2026-12-18 (4): the white screen before a background photo** ([journal](journal/2026-12-18-4-white-screen-before-the-photo.md)): cause read from the code, options written up as story M6 (Proposed), no code.

**2026-12-18 (3): what a skill is part of, and the balance agrees with the panels** ([journal](journal/2026-12-18-3-what-a-skill-is-part-of-and-the-balance.md)), on `o14-under-what`, passed by Ryan on his phone, merged as #126. UAT findings 28 to 31, from Ryan using O14.

**2026-12-18 (2): O14, the QuickStart asks what a task is part of** ([journal](journal/2026-12-18-2-o14-what-its-part-of.md), [ADR-0048](adr/0048-an-item-with-no-category-chosen-goes-in-general.md), Accepted), passed by Ryan on his phone, merged as #125. A skill is a category and the QuickStart asks what you do for it; anything else says what it's part of, or Skip puts it in General; an item's page has Change category…. T7 merged as #124. **Next:** queue item 6, W10, save a post for later or just for me (its ADR first). Parked reviews: cycle-in-site `site-defaults-from-repo` + `o11-edit-check-edit`, and `e2e-pixel-profile`.

**2026-12-18 (1): T7's review: the time once, where a move went, no Export events** ([journal](journal/2026-12-18-1-t7-review-time-once-moved-and-no-export.md)), on `history-what-happened` with T7, passed by Ryan 2026-12-18, merged as #124. UAT findings 23 to 25 built; 22 (Cello then Practice in the QuickStart) joins finding 5's story. **Next:** queue item 5, story O14 with [ADR-0048](adr/0048-an-item-with-no-category-chosen-goes-in-general.md) (Proposed, for Ryan to accept): the QuickStart asks what a task is part of, Skip means General, and an item's category can be changed later.

**2026-12-17 (10): T7, History says what happened, and when, and fits a phone** ([journal](journal/2026-12-17-10-t7-history-what-happened.md)), on `history-what-happened` (worktree `../cycle-in-wt-filter`), for Ryan's review on his phone (UAT finding 12). T6 merged as #119. **Next:** the queue in [the UAT notes](uat/2026-12-17-phone-run.md): item 5, the QuickStart asks what a task is part of (story and ADR first).

**2026-12-17 (9): T6, the focus page keeps today's done items** ([journal](journal/2026-12-17-9-t6-focus-page-keeps-done-today.md)), on `focus-done-today` (worktree `../cycle-in-wt-filter`), merged as #119 after Ryan passed it on his phone: a **Done today** list on a category's focus page, each row a link to the item with today's minutes (UAT finding 6). **Next:** the queue in [the UAT notes](uat/2026-12-17-phone-run.md): History's "what happened" label, time of day and phone layout (finding 12).

**2026-12-17 (8): History's filter fits a phone** ([journal](journal/2026-12-17-8-history-filter-fits-a-phone.md)), PR #118 after Ryan passed it on his phone: the "show" menu shrinks to the row instead of taking its longest option's width (UAT finding 21). T5 (remove a Done from History, ADR-0047) merged as #117. **Next:** the queue in [the UAT notes](uat/2026-12-17-phone-run.md), one at a time: item 2, the focus page keeps today's done items. Parked reviews: cycle-in-site `site-defaults-from-repo` + `o11-edit-check-edit`, and `e2e-pixel-profile`.

**2026-12-17 (7): T5, remove a Done from History** ([journal](journal/2026-12-17-7-t5-remove-a-done-from-history.md), [ADR-0047](adr/0047-a-done-can-be-removed-from-history-after-the-fact.md), Accepted), on `history-remove-done` (worktree `../cycle-in-wt-h13`), for Ryan's review on his phone. The Entries gear (⚙) offers Remove a Done…, which shows Remove… on each Done with a confirm in the row; it retracts exactly what that Done wrote. **Next:** the queue in [the UAT notes](uat/2026-12-17-phone-run.md), one at a time: the focus page keeps today's done items. Parked reviews: cycle-in-site `site-defaults-from-repo` + `o11-edit-check-edit`, and `e2e-pixel-profile`.

**2026-12-17 (6): O11, edit, check, edit again** ([journal](journal/2026-12-17-6-o11-edit-check-edit.md)), on `o11-edit-check-edit` (worktree `../cycle-in-wt-o11`), passed by Ryan 2026-12-19. Name your site explains site.yaml, the repo defaults and how to edit a line; Your site is on its way adds Check it, change it with Edit site.yaml again. Goes with cycle-in-site's `site-defaults-from-repo`. **Next:** the review queue in the day's UAT notes (on `phone-run-fixes`).

**2026-12-17 (5): ADR-0046 accepted; quick starts move with features** ([journal](journal/2026-12-17-5-adr-0046-accepted-and-quick-starts-rule.md)). ADR-0035 and ADR-0042 superseded by it in part; W11 Accepted. New rule in `CLAUDE.md` (Ryan): a change to anything a quick start walks updates that quick start in the same branch, and stories name the quick starts they touch. **Next:** W11 (with O11 and O13), W10 with its own ADR (with O13).

**2026-12-17 (4): publish in one tap, and drafts** ([journal](journal/2026-12-17-4-publish-in-one-tap-and-drafts.md)). From Ryan's UAT: [ADR-0046](adr/0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md), Proposed: an optional fine-grained key for the site repo lets Publish commit post and photos in one tap; without it, one share sheet for all the files. Stories W10 (save a post for later, or just for me) and W11 (publish in one tap), both Proposed. Docs only. **Next:** Ryan accepts or changes ADR-0046; then W11, and W10 with its own ADR.

**2026-12-17 (3): Done after Start, Done's tick, phone fixes** ([journal](journal/2026-12-17-3-done-after-start-and-phone-fixes.md), [ADR-0045](adr/0045-a-plain-done-after-start-logs-the-time-since-it.md), accepted), on `phone-run-fixes` (worktree `../cycle-in-wt-fixes`), not committed yet (waiting on Ryan's check). A plain Done after Start logs the time since it; Done shows "Done ✓" for a moment; "Time-option" no longer shows on the item page; panel headings don't break at phone width; a tap anywhere on an item's History row opens it; no text field makes a phone zoom (16px on touch screens, checked by `e2e/phone-zoom.e2e.ts`); the Background dialog fits a phone's screen and keeps Close at the top; pulling past the top or bottom of the page peeks. Findings for the whole run: [UAT notes](uat/2026-12-17-phone-run.md). **Next:** a story for the QuickStart asking what a task is part of (e.g. farm → Walk the puppy).

**2026-12-17 (2): the site steps, from Ryan's phone run** ([journal](journal/2026-12-17-2-site-steps-from-the-phone-run.md)), on `site-steps-wording` (worktree `../cycle-in-wt-site`), not committed yet (waiting on Ryan's check). Turn on Pages says **Repository** variable and that **True** is fine; Your site is on its way says to expect a 404 until the first build and links to the repo's Actions page; its stale "posts come next (W2)" hint now points to Publish…. Ryan's walking the quick starts on production in Chrome on his iPhone; his site is `randallard/RKhetlyr-Quests`. **Next:** "Name your site" wording once cycle-in-site's `site-defaults-from-repo` lands; the rest of his phone run.

**2026-12-17 (1): an Android phone in the e2e suite** ([journal](journal/2026-12-17-1-a-pixel-project-for-android.md), [ADR-0044](adr/0044-e2e-also-runs-as-an-android-phone.md), Accepted), on `e2e-pixel-profile`; Ryan passed the help page on his phone 2026-12-19. A `pixel` Playwright project (Pixel 7, light, GPU compositing on SwiftShader). It found that the backup help page's code block wasn't keyboard-reachable at phone width (fixed), and that `background.e2e.ts` keyed inks by project name (now by colour scheme). 177 e2e pass. Ryan is walking the quick starts on production at https://randallard.github.io/cycle-in/ in Chrome on his iPhone. **Next:** his notes from that run; then a line on the site and post steps for when a link opens the GitHub app, and a mention of the app's template option (journal has the details).

**2026-12-16 (3): compliance and stance review merged (#108); ADR-0005's plan; Epic H.** All 4 compliance gaps closed. Stance review ([review](reviews/2026-12-16-stance-review.md)): nothing stale but a dead pnpm key, removed. **ADR-0005 stays Proposed** (Ryan, 2026-12-16) until B4 or the cardistry work starts; then it splits into one ADR per decision, each superseding the part of ADR-0003 it changes. **New Epic H** in [stories](stories.md): things a static site can't do (H1, reminders while the phone is locked), with K3, O4 and B4 noted as already waiting on a hosted version or an app. **The risk tool stays deferred** (Ryan), next look when a compromise reaches a version range we use. **The TypeScript 7 lint trial** (oxlint + tsgolint, ADR-1010) runs here before 2027-01-15 (Ryan), tracked in the template-propagation effort.

**2026-12-14 (9): O13 built, publish your first post** ([journal](journal/2026-12-14-9-o13-publish-your-first-post.md)), #101, auto-merge on. A new quick start on What next?, offered once the site is started and ticked once a post is in the log. Its one screen explains posts and lists the items (newest check-in first); choosing one opens W2's publish form on that item's page. Also fixed the O9 and O11 story headers. 311 unit, 118 e2e. **Next:** Ryan's first real post.

**2026-12-16 (2): the backup e2e flake was a lost write** ([journal](journal/2026-12-16-2-backup-e2e-race.md)), #105, merged. `append` resolved before IndexedDB committed, so a reload right after an action could lose it. That unblocked #101 (O13, publish your first post) and #104, both merged. **Next:** as in (1).

**2026-12-16 (1): research moves to research-kit; R1 withdrawn** ([journal](journal/2026-12-16-1-research-moves-to-research-kit.md)). R1 and R2 are Withdrawn in the stories, replaced by [research-kit](https://github.com/randallard/research-kit), now public. The README's new "Research an effort" section points to its walkthrough, which shows how cycle-in, cycle-in-site and research sites fit. **Next here:** O9's "Research it first" links to the walkthrough; later, read an effort's `research.json` (kiss-ai step 9).

**2026-12-14 (8): W5 built in cycle-in-site, and what W6 costs** ([journal](journal/2026-12-14-8-w5-built-and-what-w6-costs.md)). W5 is cycle-in-site's #5 (auto-merge on): share links for Facebook, X, Bluesky, Threads and Pinterest, a Mastodon server box and an Instagram caption, with the site's one small script (its ADR-0013, Proposed). W6's check: Buttondown's free plan covers 100 subscribers, but tags and RSS-to-email are paid add-ons ($9 a month each), and no per-feed tag filter is documented. **Next:** Ryan chooses how W6 sends.

**2026-12-14 (7): W3 built, photos in a post** ([journal](journal/2026-12-14-7-w3-photos-in-a-post.md)), on `w3-post-images`, not committed yet (waiting on Ryan's local check). Ryan accepted ADR-0042 (0041 stays Proposed). Up to 6 photos per post, redrawn on the device (GPS and all metadata gone, 1600 px), each described; a post with photos is saved as files and added in one commit on GitHub's upload page, since the site's build needs post and photos together. 1,828 random photo posts passed cycle-in-site's `parsePost`. 309 unit, 116 e2e. **Next:** W5.

**2026-12-14 (6): W2 built, publish a post** ([journal](journal/2026-12-14-6-w2-publish-a-post.md), [ADR-0042](adr/0042-a-post-is-recorded-when-you-say-its-committed.md)), on `w2-publish-a-post`, merged as #96. Publish… on an item, or publish on a check-in with a note or link, gives a form, then a preview of exactly what goes public, then GitHub's editor holding the post; "I've committed it" records a `post-published` event, and the item's "on your site" panel links to each post. 2,809 random posts went through cycle-in-site's own `parsePost` and read back unchanged. 309 unit, 114 e2e. **Next:** W3, images.

**2026-12-14 (5): W1 and O11 built, start your public site** ([journal](journal/2026-12-14-5-w1-o11-start-your-public-site.md), ADR-0035), on `o11-public-site`, PR opened with auto-merge. A `site-set` event keeps the site repo's address in the log; Start your public site on What next? walks the template, Pages, the address, site.yaml and the site's address, and Again picks up at naming the site on any device. #94 (O8–O10) merged. **Next:** W2 is next for Epic W.

**2026-12-14 (4): O9 built, start an effort (go straight to tasks)** ([journal](journal/2026-12-14-4-o9-start-an-effort.md), [ADR-0041](adr/0041-the-quickstart-writes-only-events-another-screen-already-writes.md), Proposed), on `o8-what-next` with O8 and O10, PR opened with auto-merge. From What next?: name the effort, tick what already belongs under it, add a first task (or Not yet). It writes B2's label and placement events before the items. "Research it first" joins with R1. **Next:** O11 (with W1), ADR-0041 to be accepted; O12 waits on R2.

**2026-12-14 (3): O8 and O10 built, What next? and moving to another device** ([journal](journal/2026-12-14-3-o8-o10-what-next-and-another-device.md)), on `o8-what-next`, PR opened with auto-merge. The What next? card shows on the QuickStart's last screen, on the board until it's put away or done, and always from the top bar. Its one entry so far is O10: back up here, the steps for the other device, photos if there are any, then a tick. O9, O11 and O12 join the card as they're built. #93 (O7 and the Epic O docs) merged. **Next:** O9.

**2026-12-14 (2): O7 built, the core QuickStart ends with a backup plan** ([journal](journal/2026-12-14-2-o7-the-quickstart-ends-with-a-backup-plan.md)), on `o7-backup-in-quickstart`, PR opened with auto-merge. After Add these, K1's Keep this safe is the walkthrough's last step: Back up now makes the backup and You're set up says so; Not now holds until tomorrow. No step when nothing was added or a plan exists. R1 is in a stash. **Next:** O8.

**2026-12-14 (1): the QuickStart is a short core, then quick starts** ([journal](journal/2026-12-14-1-quickstart-core-then-quick-starts.md)). Stories O7–O12 in Epic O. The core QuickStart (background, welcome, a skill, task or video) gains a backup plan as its last step (O7). A **What next?** card, at the end of the QuickStart and on the board, offers quick starts: start an effort (O9, which replaces O6), use it on another device (O10), start your public site (O11, offered to everyone) and share an effort (O12). R1 is built but uncommitted (kept in a stash, branch `r1-research-notebook`), to be discussed later. **Next:** O7.

**2026-12-13 (19): W4 built, the public site is live** (from 7561). The public site's build is in cycle-in-site (#1, #2); Pages is on, live at https://randallard.github.io/cycle-in-site/ (#92, [journal](journal/2026-12-13-22-w4-built-site-live.md)). **Next for Epic W:** a first real post and a Bridgy Fed check, then W1 (the site-set event) here. 7561 has journals -23 to -29 left and no new ADRs.

**2026-12-13 (17): K1 and K2 built, a backup plan after your first progress** ([journal](journal/2026-12-13-35-k1-k2-a-backup-plan-after-your-first-progress.md)), on `k-keep-it-safe`, PR opened with auto-merge. Once there's progress, **Keep this safe** asks how (email to yourself, recommended; or a synced folder) and when (once a day by default; twice a day; every 10 changes; weekly); **Not now** waits until tomorrow. When a backup is due the board says how many changes there have been, with Back up now and Change plan; the top bar always has **Back up**. The share sheet sends the file where it can; elsewhere it downloads and an email draft opens. K2 is `public/backup-help.html` (Gmail filter and Apps Script, Outlook rule and Sweep, iCloud rule). **Next:** R1.

**2026-12-13 (16): #89 merged, Epic M is on main.** All CI checks green; auto-merge merged it at 23:30 UTC. M1–M4 are Done, and B2's #74 was marked merged with it. K1 was started on `k-keep-it-safe`.

**2026-12-13 (15): main merged into `m-what-moves-me`, for its PR.** Main's T1–T4, Epic W and ADR-0035 came in. Five conflicts were resolved by keeping both sides: the ADR index rows (now in number order), `reduce.ts` (T2's removed entries, and B2's category aliases applied to them too), `format.ts` (M3's `creditHtml`, and main's `fmtDay`, `wasHtml` and `cadenceLabel`), `app.ts`'s imports, and `style.css`. B2's journal moved from `2026-12-13-6-…`, which main's handoff entry holds, to **`2026-12-13-34-b2-efforts-as-category-names.md`**, in Epic M's range. B2 (#74) is still open and behind main; this branch carries it, so when this PR merges, #74 is marked merged too.

**2026-12-13 (14): ADR-0035, W8 and W9 merged on main, and a new repo, cycle-in-site** (by 7561; main at `ea36413`):
- **#87, ADR-0035** (accepted; journal 2026-12-13-20): the public site is a repo of its own, made from a `cycle-in-site` template. cycle-in writes to it through prefilled-file links and holds no token. The site's address is a `site-set` event in the person's own log.
- **#88, stories W8 and W9** (Proposed; journal 2026-12-13-21). W8: banners from config, then an optional ad service, which needs a custom domain, a consent banner, review, and a look at Pages' terms. W9: a "Made with cycle-in" footer credit, on by default (`credit: false` turns it off), linking to a new cycle-in splash page.
- **New repo `randallard/cycle-in-site`**: public, a GitHub template, and on the home box (`gr create`). Its ADR-0001 to ADR-0011 are accepted; ADR-0011 gives themes fixed banner, ad and credit slots. No build code yet. **Next for 7561:** W4, the first build there.
- main's 18 commits not yet on `data` were pushed by 7561 the same day.

**2026-12-13 (13): M4 built, photos backed up on their own** ([journal](journal/2026-12-13-33-m4-photos-backed-up-on-their-own.md)). A `cycle-in-photos` file of its own (pictures as base64 JPEG, subjects, credits, the device's style); the event bundle is unchanged. The board's one Import button takes either. The Background dialog gains **Back up and move** (Back up photos, Import photos…), offers *"Your photos changed. Back them up?"* while they differ from the last backup (a stored fingerprint, derived, not a flag), and asks about the style on import when it differs. **At most 35 photos**, everywhere a photo can be added. **Next:** K1 and K2, then R1; before the PR, take main in (T1–T4, Epic W).

**2026-12-13 (12): no QR code; photos backed up apart; Epic K, backups** ([journal](journal/2026-12-13-32-no-qr-code-photos-apart-and-epic-k-backups.md)). Ryan dropped M3's QR code: on a computer you pick one background to start with and bring phone photos over by export and import, so **M3 is complete** (`e5a9dfe`, pushed to `data`). **M4 is revised**: photos get an export file of their own, offered when they change, apart from the data's export, which is unchanged; **at most 35 photos** (about 12 MB as a file, 19 MB at worst). **Epic K, keep it safe**, is new: K1, choose a backup plan after your first progress (email it to yourself, recommended; once a day by default, or twice a day, every 10 changes, weekly; a line on the board, never a pop-up); K2, help filing backups in your email; K3, backups that need no tap (a paid service, or W7's sender), Proposed. M4 followed (13).

**2026-12-13 (11): M3 built, apart from its QR code** ([journal](journal/2026-12-13-31-m3-pick-a-background-first.md)). On a device with no photo, the QuickStart opens on *"Let's pick a fun background…"* with four equal choices: upload, an example (the 13, from small copies), a search (Openverse, CC0 and public domain only, sharp photos first, small ones marked soft), or skip. The photo's credit is kept and shown on peek. Nothing goes in the log. M2 is committed (`223f16b`) and pushed to `data`. The QR code was dropped in (12).

**2026-12-13 (10): Epic W written, a public web people can follow** (#86, docs only, by 7561; main at `1a40a6e`; journal 2026-12-13-19). Stories W1–W7, all Proposed: one public site on GitHub Pages from a `cycle-in-site` template, so forks can start their own (W1); one post per publish through prefilled-file links, no token (W2); images stripped of location before upload (W3); feeds per category and tag, and Bridgy Fed (W4); share links, including X and Instagram's caption (W5); email by category on Buttondown first (W6); Ryan's own sending service on the home box, a separate project not created yet (W7). **Next for 7561:** W1's ADR, from 0035.

**2026-12-13 (9): M2 built, a new photo on each open and each day** ([journal](journal/2026-12-13-30-m2-a-new-photo-each-open-and-each-day.md)). Never the last one twice running; the same one while moving around; a new one after midnight in an open app (checked each minute and on returning to the tab); **Next photo** on the top bar once there's more than one. Which photo shows is stored as `{ id, day }` in `localStorage`; the choice is pure (`nextPhoto`). Journals for Epic M today are -30 to -39 (Epic T holds -18 to -29, and ADRs from 0035). `e2e/history-checkins.e2e.ts` fails between 12:00 and 12:25 local time on this branch (C5's own timing); fixed on main by T4, #85. M3 followed (11).

**2026-12-13 (8): Epic T merged on main: T1, T3, T2 and T4** (built by a second session, which leaves PROGRESS to this one; main at `e76c954`):
- **T1, Done logs time**, #78 (ADR-0028, journal 2026-12-13-7): a plain Done logs 5 minutes (`doneMinutes`), unless the item already has minutes that day. A Done ▾ menu offers since Start (up to 3h), 5m to 1h00, no time, or other… (1–1440).
- **T3, undo a Done**, #82 (ADR-0030, journal 2026-12-13-11): an Undo button on the status line after a Done retracts exactly what it wrote, the item-done and its `via: "done"` log.
- **T2, fix a logged entry**, #83 (ADR-0029, accepted; journal 2026-12-13-12): edit an entry's minutes and day, or remove it, with a "20m (was 30m)" trail. Removed entries stay listed, struck through, with Put back, in the item's log and in History. History links item names to their pages and has "Show all N entries".
- Docs only: #79, #80, #81 (stories T2–T4, the ADR-0029 drafts; journals 2026-12-13-8 to -10).
- **T4, History lists what happened to items**, #85 (ADR-0033 and ADR-0034, accepted; journal 2026-12-13-18; main at `56dd46f`), **completing Epic T**: History's Entries list gets a row per item change (added, renamed, moved, cadence, done, archived, unarchived, held, released) from the live log, so an undone Done leaves no row. A Done and its `via: "done"` log are one row, with the minutes. An Everything / Time only / Item changes switch filters the list; the sums don't change. It also fixed `history-checkins.e2e.ts`'s noon flake, and History e2e tests that count rows now press "Time only" first. The ADRs were proposed on #84, with journal 2026-12-13-17. From here 7561 takes ADRs from 0035 and journals 2026-12-13-18 to -29; Epic M has -30 to -39.
- **Numbering:** main's ADR-0030 and journals 2026-12-13-7 to -12 took numbers this branch had used, so M1's ADRs are now **0031 and 0032** and its journals **-13 to -16**. B2's journal (`-6-b2-efforts…`, on #74) shares its number with main's `-6-handoff…`; this session moves it when #74 is next updated (agreed with 7561).

**2026-12-13 (7): M1 built, a photo behind the app, waiting for Ryan to try it** ([journal](journal/2026-12-13-15-m1-a-photo-behind-the-app.md), [then](journal/2026-12-13-16-frosted-panels-you-can-see-through.md), [ADR-0031](adr/0031-photos-live-in-their-own-indexeddb-database.md), [ADR-0032](adr/0032-frosted-panels-are-as-clear-as-the-photo-allows-at-aa.md), both Proposed). Background… on the top bar: style per device (frosted panels, window, none), upload or paste a link, set the subject, remove; Peek once a photo shows. Photos live in a database of their own, `cycle-in-photos`. The first frosting was 96–97% opaque and hid the photo; after Ryan's *"i want to see at least enough detail to make me think of my pets"*, panels are 30% with a 3 px blur, the photo behind them is dimmed (dark) or lifted (light) per photo just enough for AA, and text over a photo uses stronger colours. An e2e test reads real screen pixels behind a panel over an all-white or all-black photo. Screenshots: https://claude.ai/artifact/DYFtY5DsnQRmQXpRMPCTdj (private to Ryan). 226 unit, 50 e2e, all green. Ryan saw the second round of screenshots (*"The updated screenshots are great"*) and had it committed. Ryan still to try M1 on his phone and decide on ADR-0031 and ADR-0032. The branch still waits on #74 before its rebase and PR.

**2026-12-13 (6): Epic M, a photo behind the app, is the new top priority** ([journal](journal/2026-12-13-13-epic-m-a-photo-behind-the-app.md), [stories](stories.md#epic-m-what-moves-me-a-photo-behind-the-app)). Prototype `prototypes/d-backgrounds.html` (not committed: it needs Ryan's photos, which sit in `prototypes/_bg/` and are ignored through `.git/info/exclude`; to look again, copy any photos named 01.jpg … 10.jpg into `prototypes/_bg/`). Ryan chose frosted panels and window, per device; a new photo on each open and each day, not per click; tap the subject to set the crop; Openverse search; CC0 examples picked together; import asks about the style. M5 (sync photos through a private repo with a token) is Proposed and needs a decision. Branch `m-what-moves-me` is stacked on `b2-efforts` (#74), committed locally only; once #74 merges, rebase onto main and open its PR. **Example photos:** 30 CC0/public-domain candidates (5 for each of the six subjects) found through Openverse are on a private chooser page for Ryan, https://claude.ai/artifact/QVwfqVTrekkD4iNNJSZ9eh (each shows its computer and phone crop; "Copy my picks" gives the list with source links). Openverse answered with no key, and every search reported 240 results, matching the third-party claim of a 240-result anonymous cap; a burst of thumbnail requests got some refusals. StockSnap (most candidates' host) refuses direct downloads, so full-size files come from each photo's source page. Ryan picked 14 the same day and dropped one (garden-5, its StockSnap page is gone), leaving 13: [`example-backgrounds.md`](example-backgrounds.md) has them with credits, author pages and sources. StockSnap (12 of them) sits behind Cloudflare bot protection, so Ryan downloads those by hand into `~/Downloads`; the WordPress one downloads directly. All 13 are in, checked, and resized into `public/backgrounds/<key>.jpg` (2000 px long side, 3.3 MB in all; [journal](journal/2026-12-13-14-example-backgrounds-in.md)), not yet committed. **Next:** M1 (done, entry above).

**2026-12-13 (5): A second session's stories merged** (built in its own session, which left PROGRESS and `stories.md` to this one):
- **D5, forking cycle-in starts clean**, #72 ([journal](journal/2026-12-13-3-d5-forking-cycle-in-starts-clean.md)): `pnpm progress-check` in CI's fast gates fails on any tracked event export outside `src/`; `.gitignore` ignores `cycle-in-events-*.json`; `docs/SETUP.md` covers a fork.
- **C5, history shows each check-in as what it is**, #73 ([journal](journal/2026-12-13-4-c5-history-shows-each-check-in.md)): link, note, both, or just its time (a range when it closed a visit); grouped by step.
- **B3, due dates on one-off items**, #75 ([journal](journal/2026-12-13-5-b3-due-dates-on-one-off-items.md), [ADR-0026](adr/0026-a-due-date-is-part-of-a-one-off-cadence.md), [ADR-0027](adr/0027-a-dated-one-off-comes-to-the-top-its-own-number-of-days-ahead.md)): a due date is `cadence.due`, and each dated one-off comes to the top its own number of days ahead (3 by default).
- **T1, Done logs time**, #76: the story only (Accepted), with open points for its ADR.

B2's branch merged main in (one conflict, both ADR rows kept in `adr/README.md`), and its journal was renumbered to `2026-12-13-6-…` because 7561's D5 entry took `-3-`.

**2026-12-13 (4): B2 built, efforts as category names** ([journal](journal/2026-12-13-34-b2-efforts-as-category-names.md), [ADR-0025](adr/0025-efforts-are-category-names-with-a-parent-and-a-label.md), accepted by Ryan). A category can be labeled skill or effort, put under another, and renamed (an alias, so old entries follow) from its focus page. Its totals include everything under it. Three new events, `src/core/categories.ts`, `minutesByCategoryTree`. 169 unit, 36 e2e. Ryan tried it on the phone and OK'd it; committed on `b2-efforts` and opened as a PR with auto-merge. **Next:** R1, the research notebook.

**2026-12-13 (3): the QuickStart walkthrough (O1–O3) and C2, committed after Ryan's phone run** ([journal](journal/2026-12-13-1-quickstart-walkthrough.md), [ADR-0024](adr/0024-the-quickstart-writes-only-what-the-add-form-and-c2-already-write.md), [ADR-0023](adr/0023-a-looping-step-opens-from-the-shows-pasted-player-link.md)). An empty cycle-in opens on "Welcome to cycle-in. Want help getting started?" and walks a skill, a task (in parts, with times) or a video (a link and the part to practise) through to the same events the add form and C2 write. Ryan's water habit was its first test (*"the first task looks good do commit"*). That run found two things, both fixed:
- **"Add these" did nothing on his phone.** Plain http on the home network isn't a secure context, so `crypto.randomUUID` was undefined. Every id now comes from `src/shell/ids.ts` `newId()`, with a `getRandomValues` fallback.
- **The grey examples read as answers.** They now say "e.g.", and a blank part is skipped.

The same evening reshaped the stories: "concern" is now **effort**; B2 is the compromise (category names with parent, label and rename events); new **Epic R** (R1 research notebook, R2 publish on GitHub Pages, R3 where I left off, R4 review, R5 a few free minutes); O6, D6 and B2a. Build order B2 → R1 → R3 → R5 → O6 → D1 + R2 → B2a → R4 → D6. 160 unit, 30 e2e.

**The stance review is deferred** at Ryan's request (2026-12-13: *"I want to put the review off a bit"*). The last one was 2026-10-31, and docs hygiene warns that one is due.

**Next:** B2's ADR (the compromise), then B2 itself; C5 is still open.

**2026-12-13 (2): ADR-1025 taken from the template** ([journal](journal/2026-12-13-2-adr-1025-security-fixes-wait-out-the-age-gate.md), [ADR-1025](adr/1025-security-fixes-wait-out-the-age-gate-by-default.md)). This was Ryan's top priority of the day. A security fix now waits out the one-day age gate unless we're exposed and it's urgent. Renovate's security PRs keep the wait (`vulnerabilityAlerts`), and the conventions skill says to run `pnpm audit --fix` only with `--no-add-release-age-exclusions`. `pnpm audit` was clean and Dependabot alerts are on, so no lockfile change was needed. **Next:** the dev steps below.

**2026-12-13 (1): onboarding is the next priority, after the loop work** (Ryan, 2026-12-13). New stories in [`stories.md`](stories.md):
- **Epic O, the QuickStart.** O1–O3 and O3b are accepted, O4 (Haiku) is proposed, and O5 is parked. The first real test is Ryan's water habit, run through the walkthrough on his phone.
- **Epic P, work through a piece section by section.** Proposed from Ryan's practice flow: a video per song under one skill, one section looping at a time, and play-throughs now and then.
- O3b, loop part of a video straight from its link, is merged in branching-video (#90, `be41318`, its ADR-0042).
- C2 (loop a step of a show) is built on branch `c2-loop-step`, uncommitted, and waits on Ryan's try.

**Next:** Ryan tries C2, then commit and PR; then O1 → O2 → O3; then Epic P.

**2026-12-06 (1): C2 built, a looping step as a task** ([journal](journal/2026-12-06-1-c2-a-looping-step-as-a-task.md), [ADR-0023](adr/0023-a-looping-step-opens-from-the-shows-pasted-player-link.md)). On an imported time-option's page, "loop this" on a step asks once for the show's player link (Ryan's choice), and Start then opens `…&loop=1#<step>` in a new tab. New events `loop-step-set` and `loop-step-cleared`; `src/core/loop.ts` with 5 properties. 147 unit, 18 e2e (3 clean runs, with a new axe check). **On branch `c2-loop-step`, not yet committed: Ryan checks it in the app first.** **Next:** Ryan's check in the dev server; commit, PR, merge; then C5.

**2026-12-04 (6): C4 and C1 merged.** C4 is #55 (`52316a9`). In branching-video, C1 is #78 (`faa4890`) and the fix for cuts within one video is #80 (`eeb058d`). The repo's "Allow auto-merge" setting is now on (Ryan, 2026-12-04; the option ADR-1023 leaves to the repo), so Renovate's routine PRs merge as soon as their required checks pass, and `gh pr merge --auto` queues a merge. **Next:** C2 (a looping step as a task), which opens a C1 loop link from a time-option. See `stories.md`.

**2026-12-04 (5): end of day.** C4 is on #55, green and waiting to merge. In branching-video, C1 (#78) was checked on real YouTube: it loops, and turning the loop off restores normal routing. That check found a bug from before C1, where cuts within one video stalled. It's fixed on branching-video #80 (ADR-0040). C2 opens a C1 loop link, so it doesn't depend on #80, but it's worth merging #80 first so a looped step's neighbours play properly. **Next:** merge #55; once branching-video's #78 merges, C2 (a looping step as a task).

**2026-12-04 (4): C4 built, a check-in's link is optional** ([journal](journal/2026-12-04-4-c4-a-check-ins-link-is-optional.md)). A link, a note, both or neither all save, and neither is a bare check-in. A link must still be http(s). No new event: `time-logged` already had every field optional, and only the form required a link. `core/checkin.ts` holds the rule with 4 fast-check properties. 140 unit, 14 e2e. Also: #53 (C3) merged as `3453e16` and `main` went home. `data` refuses deleting the old `c3-visits` (harmless; its content is in `main`). **Next:** merge the C4 PR; then C5 (history shows each check-in as what it is); C2 once branching-video's C1 is merged.

**2026-12-04 (3): advisories cleared** ([journal](journal/2026-12-04-3-advisories-cross-spawn-minimatch-tar.md)): cross-spawn (critical), minimatch, glob and tar, all in dev tooling. tar moves to 8.x, a third bounded cross-major override. These advisories turned `main` and the C3 PR red. Merged as #54 (`24cd164`).

**2026-12-04: C3 checked in the app, and PR'd** ([journal](journal/2026-12-04-1-c3-checked-in-the-app.md)). First checkout on tenx; `main` fast-forwarded to GitHub's (10 Renovate merges). On `c3-visits`, rebased onto it: lint, `tsc -b`, 130 unit, 12 e2e, casts and docs hygiene all pass. In the dev server: opening an item records one visit (OPENED), reopening and reloading keep it at one, and Done closes it (11:46 AM–11:47 AM). The WIP is folded into one commit, PR #53. Home refused the force-push of `c3-visits` (non-fast-forward, by design), so `data` still holds the old WIP there ([correction](journal/2026-12-04-2-home-refused-the-force-push.md)). Merged as #53 (`3453e16`).

**2026-11-22 (3): C3 built, every visit records its time** ([journal](journal/2026-11-22-2-c3-every-visit-records-its-time.md), [ADR-0022](adr/0022-a-visit-is-derived-from-the-events-already-logged.md)). Visits are derived from the events already logged (no new kind; `item-started` gains `via: "opened"`), opening an item's page records one once a day, and the item page lists them. 130 unit tests (4 new properties), 12 e2e.

**2026-11-22 (2): stories accepted (all of C and B, Ryan 2026-11-22)** ([`stories.md`](stories.md)): Epic C, the cello loop (C1 loop a step, in branching-video; C2 a looping step as a task; C3 every visit records its time; C4 a check-in's link is optional, since today it's required; C5 history shows link, note or time), and Epic B, a backlog, concerns and due dates (B1 a not-started stage; B2 concerns as goals that lead to research, shows and repos, linked both ways; B3 due dates; B4 reminders, after ADR-0005; B5 moving the `work/personal-backlog` list over), and Epic D, concern repos that people can read, fork and take on into their own cycle-in (a *recipe* is shared, never an export; forking cycle-in starts clean because progress lives in the browser, and CI will keep export files out of repos). **Next:** build C3 (every visit records its time) on its own branch.

**2026-11-22 (1): ADR-1024 from the template** ([journal](journal/2026-11-22-1-adr-1024-explicit-deny-toml.md)): an explicit `deny.toml` with `unmaintained = "all"`. The ADR is copied. No `deny.toml` here, because there's no Rust and no cargo-deny job. **Next:** as in the line below.

**2026-11-21 (2): ADR-1023 from the template, routine Renovate updates merge themselves** ([journal](journal/2026-11-21-2-adr-1023-renovate-automerge.md)). Minor and patch updates of 1.0+ packages, plus digest, pin and lockfile updates, merge once CI passes. Majors and 0.x minors stay manual. Branch protection is on `main` now (8 required checks, matching branching-video). **Next:** confirm the first automerge (the lockfile PR, after its age gate clears); the remaining items are in the line below.

**2026-11-21 — Renovate backlog cleared** ([journal](journal/2026-11-21-1-renovate-backlog-cleared.md)). 14 PRs merged incl. vitest 5 and setup-node v7; `main` green. **Renovate is installed** (the old "install the Renovate app" item is done). #25's red CI was a withdrawn picomatch advisory. **Next:** merge #30 (lockfile) once the age gate clears; fix `SETUP.md`'s stale Node/pnpm versions; user guide + glossary; the cello epic (looping section as a task; check-ins as link, note, or just a time) once Ryan confirms the stories; Phase 2 (ADR-0005).

**2026-11-01 (3): ADR-1022 from the template, Node 26 as the floor** ([journal](journal/2026-11-01-3-adr-1022-node-26-floor.md)). `engines` `>=26.0.0`, `@types/node` 26.6.6. Local gates pass. Merged as #10 (`a9d29e6`), CI green on `main` with e2e passing.

**2026-11-01 (2) — ADR-1020 from the template** on `adr-1020-node-26`: CI on Node 26, `engines` and `@types/node` stay 24 (Renovate rule), ADR-1013 superseded; no code change. **Next:** merge; install the Renovate app; Phase 2 (ADR-0005). See [journal](journal/2026-11-01-2-adr-1020-node-26-in-ci.md).

**2026-11-01 — second compliance review, and its gaps** on `compliance-2026-11-01`: all nine 10-31 gaps confirmed fixed; `main`'s OSV job read 307 packages, which answers the check below. ADRs 1018 and 1019 and the template's `stance-review` inherited byte-identical; the tailored `project-conventions` gains the ADR-1018 citation and the "HTTP APIs" section (`9586dbd`). The note's other gap, pointing ADR-0004's Status at 0016/0017, was withdrawn: docs-hygiene's status grammar has no partial form, and the convention (as ADR-0020 does for 0003) keeps Status Accepted with the pointer in the index row and the superseding ADRs, which 0016/0017 already have. **Next:** merge this PR; install the Renovate app; Phase 2 (ADR-0005). See [journal](journal/2026-11-01-1-second-compliance-review.md).

**2026-10-31 (pnpm 12) — ADR-0021 carried out** on `pnpm-12`: pnpm 12.17.0, lockfile regenerated with no dependency changes. **OSV moved to v2.7.0 in the same change**: v2.3.8 reads only the first of pnpm 12's two lockfile documents (16 packages, not 307) and would have passed while scanning nothing of ours. **Next:** merge, confirm `main`'s OSV job reports ~307 packages; install the Renovate app; Phase 2 (ADR-0005). The template should take OSV v2.7.0 before any project moves to pnpm 12. See [journal](journal/2026-10-31-5-pnpm-12-and-the-scanner-that-read-half-a-lockfile.md).

**2026-10-31 (ADRs) — the stance review's two ADRs, written at Ryan's ask.** [ADR-0020](adr/0020-indexeddb-is-the-store-ahead-of-the-sync-decision.md): IndexedDB is the event store now, ahead of the sync decision (supersedes ADR-0003's storage paragraph; sync transport still open). [ADR-0021](adr/0021-move-to-pnpm-12.md): move to pnpm 12, as a change of its own (`packageManager`, `engines.pnpm >=12`, lockfile regenerated, every gate re-run). **Next:** the pnpm 12 change; install the Renovate app; Phase 2 (ADR-0005). See [journal](journal/2026-10-31-4-adrs-0020-and-0021.md).

**2026-10-31 — correction: `DEPLOY_PAGES` was never owed.** It has been set since 2026-09-18 (`gh variable list`), and the site deploys from CI: the 10-31 merge redeployed https://randallard.github.io/cycle-in/ with the same asset hashes as a local build. The "still owed" lines below carried a stale note forward. #2, #3 and #4 are merged (`c3341a2`); CI on `main` is green. **Next:** Ryan decides the stance review's two proposed ADRs (IndexedDB ahead of the sync decision; pnpm 12); install the Renovate app (config valid); then Phase 2 (ADR-0005). See [journal](journal/2026-10-31-3-deploy-pages-was-never-owed.md).

**2026-10-31 (later) — gaps 5–9 done** on `compliance-gaps-5-9`, stacked on #3: ADRs 0016/0017 record ADR-0004's amended block; Rust jobs deleted; template ADRs 1000–1017 and current skills inherited; first stance review; and Ryan's ADR-1012 answers, both yes: a CI-checked cast registry (ADR-0018; four unjustifiable casts became `isCadenceKind`/`isPeriod` guards) and axe in light and dark (ADR-0019; fixed `--ink-3` contrast in both themes). **Next:** merge #2 → #3 → the gaps PR; decide the stance review's two proposed ADRs (IndexedDB ahead of sync; pnpm 12); then install Renovate, then Phase 2. See [journal](journal/2026-10-31-2-compliance-gaps-5-to-9.md).

**2026-10-31 — first compliance review; gaps 1–4 fixed in PRs.** #2 now restores the `renovate.json` its own commit had emptied, and clears 14 advisories published since 10-14 (vite, vitest, undici, and bounded cross-major overrides for glob/minimatch); green. Stacked on it: timeouts on every CI job, Node 24, and a gitleaks secret scan. **Next:** merge #2, then the CI PR; then review gaps 5–8 (ADR-0004's amended block, the ADR-1012 questions, the inherited ADRs and skill, a first stance review), then `DEPLOY_PAGES`, Renovate, Phase 2. See [journal](journal/2026-10-31-compliance-review-and-first-four-gaps.md).

**2026-10-14 — age gate 1 day (ADR-0015) and 20 advisories cleared, in a PR.** Overrides + `vitest` 4.1.11; the expired dated ignores and `osv-scanner.toml` removed. Still owed: `DEPLOY_PAGES` repo variable, Renovate install. See [journal](journal/2026-10-14-age-gate-one-day-and-twenty-advisories.md).

**Now (2026-07-18) — a working app, not a stub, and now driven end to end in a browser.** The
board (direction B "balance board"), the `#history` view, the IndexedDB event store, and
export/import all work, and **Phase 1 of the branching-video arc is done and verified**: import a
video's `config.json`, pick/reorder its steps, walk them (advance / jump), and attach per-step
check-in links — all on the append-only event log. The 2026-07-18 in-browser pass drove the whole
slice (both config shapes, the error paths, reload, and an export → wipe → re-import round-trip)
and produced **four fixes** the 104 green tests couldn't have caught: zero-step imports silently
dropped their video provenance, the board's verb row collapsed on every advance, a blocked
`javascript:` link still rendered as a clickable anchor, and most verbs left the *previous*
status message standing. 113 tests; `pnpm build` + lint clean. Still uncommitted pending Ryan's
own look. **Next up: Phase 2** — the `interval` cadence ("every 50 min"), snooze, and the
live-refreshing list (ADR-0005). Doesn't change with the 2026-09-18 migration below. The
paragraphs below are the accreted history, oldest first.

**2026-09-18 (later): first real CI run in two months caught 7 live advisories.** The
migration's new `ci.yml` was the first push-triggered CI run since 2026-07-19 — and in the
intervening two months, 7 high-severity advisories landed against transitive dev-tooling deps
(brace-expansion, ip-address, nanoid, postcss, tar) whose pinned versions never moved, because
Renovate is still not installed (worklist #2, unchanged). Nothing wrong with the migration
itself; it just turned CI back on and the drift was sitting there waiting. **postcss and tar**
had patched versions old enough to clear ADR-0008's 14-day age-gate, so those got a
`pnpm-workspace.yaml` `overrides` entry (both are transitive, not direct deps, so a plain
`pnpm update` doesn't reach them). **brace-expansion, ip-address, and nanoid's patches are all
younger than 14 days** — genuinely no usable patched version exists yet under this project's
own quarantine policy — so those 5 GHSAs are quarantined in both `pnpm-workspace.yaml`
(`auditConfig.ignoreGhsas`) and the new `osv-scanner.toml` (`ignoreUntil` dates: 2026-09-24 for
the nanoid pair, 2026-09-28/29 for the others), self-expiring rather than needing a manual
follow-up. Verified locally, not just assumed: `pnpm audit --audit-level=high` and the
containerized `osv-scanner` both exit 0 against the current lockfile. Full narrative:
[`journal/2026-09-18-3-first-ci-run-in-two-months-finds-real-drift.md`](journal/2026-09-18-3-first-ci-run-in-two-months-finds-real-drift.md).
⚠️ **Renovate installation is now more overdue, not less** — this whole episode is exactly what
it exists to prevent.

**2026-09-18 (correction, same evening): that "verified locally" claim above was only half
right.** Pushing the fix still failed CI — `ts supply chain` passed, but `OSV scan` didn't. The
local check I'd run (`osv-scanner -r ./`, no flags) doesn't reproduce the actual gate: the
reusable workflow runs a separate `osv-reporter` binary with `--fail-on-vuln=true`, which fails
on **any** severity, not just High — 8 Medium findings I'd left alone as "doesn't block the
deploy" were exactly what was blocking it. Fixed for real this time: bumped `postcss` again
(8.5.18 → 8.5.23, a newer advisory than the one already fixed) and added an `undici` override;
`nanoid` turned out to need nothing, resolving clean as a side effect of the postcss bump
(confirmed via `pnpm why`, not assumed) — the two nanoid ignore entries came back out of both
files since `osv-scanner` itself flagged them unused. Three more findings (two older ip-address
Mediums, one vitest/`@vitest/mocker`) joined the dated ignore list, all clearing by 2026-09-29.
This time verified against the actual failing command shape, not a same-named approximation —
plain `osv-scanner -r ./` now reports "No issues found" with zero unused-ignore warnings. Full
narrative:
[`journal/2026-09-18-4-osv-scan-fails-on-any-severity-not-just-high.md`](journal/2026-09-18-4-osv-scan-fails-on-any-severity-not-just-high.md).

**2026-09-18: migrated onto `cr-ci-cd-rust-typescript-template`'s conventions.** Docs/CI only —
no application code touched, Phase 2 unaffected. cycle-in predates the template (started
2026-07-08, template's earliest commit 2026-07-18) and had independently converged on most of
the same shape, so this was additive: `scripts/docs-hygiene.py` +
`.github/workflows/docs-hygiene.yml` (mechanical ADR/journal/link checks, now gating CI — found
and fixed 5 pre-existing broken/escaping links in the process, all in cross-links to
`work/kiss-ai`, which has no public remote to link to so those became inline-code paths
instead); `.github/workflows/stance-review.yml` + `docs/reviews/` + the `stance-review` skill
(the monthly habit didn't exist here before); `.github/CODEOWNERS`; `CLAUDE.md` +
`.claude/skills/project-conventions/SKILL.md`, adapted from the template to point at
[ADR-0001](adr/0001-provable-lite-strict-ts-and-property-tests-no-rust-core.md)'s provable-lite
tier instead of the template's Rust-first defaults. **License switched MIT-only → dual MIT OR
Apache-2.0** ([ADR-0014](adr/0014-dual-license-mit-or-apache-2-0.md)) — checked directly that
this doesn't cost the fork-friendliness the original MIT pick was for, since "OR" lets a forker
comply with either. **CI restructured** from one `deploy.yml` job into the template's
`detect`/`ts-gates`/`ts-supply-chain`/`sbom`/`osv-scan`/`deploy` split (functionally what the
old workflow already did, just organized to match the template and ready for a Rust job to
attach without edits if one's ever added). ⚠️ **Not yet done: the `DEPLOY_PAGES` repo variable.**
The template's `deploy` job is opt-in behind `vars.DEPLOY_PAGES == 'true'`; the old `deploy.yml`
deployed unconditionally. Confirmed via `gh variable list` that it isn't set — **the live site
stops deploying on the next push to `main` until `gh variable set DEPLOY_PAGES --body true -R
randallard/cycle-in` is run.** Deliberately left for Ryan rather than set silently, since it's a
live GitHub setting change, not a file. `python3 scripts/docs-hygiene.py` runs clean locally.
**Resolved the same day:** `gh variable list` shows `DEPLOY_PAGES=true` set 2026-09-18 18:54 UTC,
and the site has deployed from CI since; this note just wasn't updated (found 2026-10-31).

**Status (2026-07-08, scaffolding era — superseded by the entries below):** Repo scaffolded,
pushed, and **confirmed live**: https://randallard.github.io/cycle-in/
(HTTP 200, verified directly with `curl`, not just a green CI checkmark) — Vite + TypeScript
strict + ESLint + Vitest + `fast-check`, a minimal proof-of-life page, CI (build/test/lint, a
supply-chain job, OSV-Scanner, GitHub Pages deploy), and this docs set. Two real CI bugs found
and fixed post-push (OSV-Scanner job permissions; Node 20→22 for pnpm's own engine requirement)
— see the 2026-07-08 (later still) journal entry. Nothing beyond proof-of-life is built yet:
the real data layer is an explicit stub. Low-key personal project
— no deadline, work on it as time allows. Not currently reflected in `work/README.md`'s
"Right now" line (by choice) — see `work/`'s own index instead.

**The core is built ([ADR-0003](adr/0003-append-only-event-log-core.md), reviewed by Ryan and
committed 2026-07-08).** The append-only event log + pure reducer +
calendar-period cadences + category-balanced selection + rollups are implemented in
`src/core/` (`events.ts`, `reduce.ts`, `time.ts`, `cadence.ts`, `select.ts`, `rollup.ts`) with
24 passing tests including the flagship properties (reducer permutation-invariance, selection
monotonicity/determinism/caps). The sync-model question is still open but **demoted** by
ADR-0003: any transport that can union two event sets works, so it no longer blocks anything.

**2026-07-10 session:** the **IndexedDB event store is built** (async `EventStore`, `put`
keyed by event id so appends are idempotent — sync-replay safe; `fake-indexeddb` vetted per
ADR-0002 for tests; demo seeds only an empty store, so persistence is visible across
reloads). **Week start is now a config value** (`weekStartsOn` in `src/core/config.ts`'s
`CycleConfig`, default Monday), threaded through cadences, rollups, and selection. **License
decided: MIT** (Ryan's pick, fork-friendliness the criterion) — `LICENSE` + package.json +
README "Fork it" section. The **GitHub remote was missing from this checkout** (fleet
remotes only) and was restored as `origin`. 31 tests passing. New scope recorded below.

## Scope & requirements (2026-07-10 additions)

- **Fork-and-configure goal**: people can fork this repo, set their preferences, and start
  using it easily. Consequence: user preferences accumulate in `src/core/config.ts`
  (`CycleConfig` — `maxOptions`, `weekStartsOn` so far), never scattered; a friendlier
  settings surface comes with the real UI; MIT license supports this.
- **Terminology convention**: in requirements Ryan states, "I"/"my" means **the user**/"the
  user's" — features are for any user of a fork, not hardcoded to Ryan.
- **YouTube playlist integration**: the user can hook into **specific playlists on their
  YouTube account** as an item source (alongside the BV bundle and custom reminders).
- **"Planning" section on the main page**: shows, per configured YouTube playlist, **how many
  videos are not yet incorporated or set to cycle in** — the backlog view that makes
  un-onboarded material visible. (How a static site reads playlists — Data API key for
  public playlists vs OAuth for private ones, per-fork key config — is an open question
  below.)

### 🔗 Possible fourth item source: compiled skill-resource documents (noted 2026-07-30)

Item sources today are the branching-video bundle, custom reminder lists, and YouTube
playlists. A fourth shape surfaced from a **different effort** and is worth knowing about
before the item-source interface hardens: a **compiled markdown document** — online resources
for a skill, gathered, summarized, and indexed — where the document's indexed sections map
onto practice items more or less directly.

The motivating example was *"exercises for building bow strength for playing the cello,"*
which is not a coincidence: **cello is this project's own example of a newly cycled-in
skill**, piano its example of one being kept from atrophying. So the example query and this
app's core use case are the same thing.

This is TCSearch's "documentation-building search" idea, tracked in
`~/Development/work/kiss-ai/PROGRESS.md` (Track 2) with
the narrative in `kiss-ai/journal/2026-07-30.md`.
**One of Ryan's projects would emit what this one ingests** — worth not designing either half
in isolation.

**Nothing is committed to here.** No scope change, no dependency on kiss-ai, which is early
and blocked on its own migration step. The actionable part is narrow: when the item-source
interface gets designed, **don't assume every source is a feed of discrete items** — a source
may be one document that has to be *decomposed* into items. Designing for that case costs
little now and is awkward to retrofit.

**2026-09-18: a second worked example, and a gap named around it.** A second
documentation-building-search case (ACL injury prevention) surfaced the same way the cello one
did, and Ryan named a bigger flow it sits inside: notice something → research it (TCSearch) →
decide whether to build it into daily life → set a long-term plan → **weigh it against
everything else already claiming time, deliberately.** That last step isn't in this app today
— category rollups answer "how did time actually split" after the fact; nothing answers "what
would adding this cost, against what it's meant to serve" at the moment of deciding to cycle
something new in. Not designed, not scoped. Full note:
[`journal/2026-09-18-1-a-finite-time-flow-around-the-fourth-item-source.md`](journal/2026-09-18-1-a-finite-time-flow-around-the-fourth-item-source.md).

**2026-07-10 (later): the export/import event bundle is built** — `src/core/bundle.ts`
(serialize deterministic and diff-clean, envelope-validated parse that imports
newer-version events losslessly, union by event id) plus Export/Import buttons on the demo
page. Manual cross-device sync now actually works end to end; 42 tests passing. With this,
worklist #6 (event-log data model) is fully closed.

**2026-07-10 (evening): the choices page is real.** Two design mockups live in
`prototypes/` (dev-server-only pages, per Ryan's preference — no Artifacts); Ryan picked
**direction B ("balance board") completely**. `src/ui/` now implements it against the live
event store: balance bar, pinned & timed strip, per-category panels with day/week/month
attention, all action verbs (done / start / hold / release / not-today / bump / change
cadence / archive / log time at item and category level), add-item form, hash-routed
category focus, first-run empty state, impressions recording, export/import in the top bar,
and a Planning panel with an empty state until YouTube lands. Demo seeding removed. Category
colors are a CVD-validated palette with the warm band reserved for overdue-orange.

**2026-07-12 session: tags + the history view.** Scenario that drove it (Ryan): "bucked
bales for a few hours — mark it exercise *and* farm work, and see time by
category/sub-category over day/week/month/year(s)". Decision: **tags on `time-logged`**
(Ryan picked tags over double-logging) — an entry keeps its one category (what the balance
board weighs and selection balances) plus optional `tags: string[]` as extra lenses, so tag
totals may overlap; `[]` normalizes to absent, `log-corrected` can replace or clear the
list, and the bundle parser (envelope-only validation) already imports tagged events
losslessly. Core: `rollup.ts` gained the `year` period, `periodKey`/`periodStart`/
`periodStarts`, `minutesByTag`, and `minutesSeries` (last-N-periods buckets with a
filter+group callback — by category, by sub-category within one category, or by category
among entries carrying one tag); 49 tests passing including new properties (series buckets
partition the in-range total across all four periods; period starts round-trip their own
keys). UI: both "Log time…" forms take comma-separated tags; a **hash-routed `#history`
view** (from design mockup C in `prototypes/`, built on direction B's language) renders
stat tiles, a stacked-column SVG chart with hover/keyboard tooltips (day/week/month/year
switcher; show-filter for all categories / one category by sub-category / one tag by
category), by-category and by-tag breakdowns, and the raw entries table. Shared string
helpers moved to `src/ui/format.ts`. The category palette was validated programmatically
for CVD/contrast in both themes (passes; light mode's sub-3:1 hues are covered by the
table view). Verified end to end headlessly via a seeded-IndexedDB smoke page
(`prototypes/_smoke-history.html`, dev-only, seeds its own `smoke-history` DB — handy for
demoing the history view with data; delete freely).

**2026-07-17 session: planned the video-import → steps → intervals → reminders arc.**
Design only, no code. Ryan described his most-wanted next flow ("take a video I like, add it,
track which step I'm on, come up every 50 minutes, ding at me, let me snooze"); pulled apart
it's six flows, most already boned in the ADR-0003 model. Naming decided: list items are now
**"time-options"** (was the placeholder "items"). Two forks Ryan called: **reminders are
foreground-only for v1** (a static Pages PWA can't reliably ding when closed/locked — no push
server, wake-a-closed-PWA APIs are Android-only; foreground sound+notification while open is
honest and iPhone-safe), and **build order is import-first**. Written up as
[ADR-0004](adr/0004-branching-video-import-time-options-steps-check-ins.md) (import model:
BV `config.json` parser, time-options carrying step sequences, check-ins as `time-logged` +
`nodeId`) and [ADR-0005](adr/0005-interval-cadence-foreground-reminders-snooze.md) (an
`interval` cadence alongside the calendar kinds — amends ADR-0003's "no elapsed" stance for
this one explicit intent — plus a `snoozed` event and foreground reminders). Both **Proposed**:
model shapes await Ryan's local review. Full narrative:
[`journal/2026-07-17-1-video-import-steps-intervals-and-reminders.md`](journal/2026-07-17-1-video-import-steps-intervals-and-reminders.md).

**2026-07-17 (implementation): Phase 1 shipped (branching-video import + steps + check-ins).**
The whole import-first slice is built and green (104 tests, `pnpm build` clean; pending Ryan's
in-browser verification, uncommitted per his rule). See the
[2026-07-17-2 journal entry](journal/2026-07-17-2-phase-1-branching-video-import-steps-check-ins.md)
for the narrative.

**2026-07-18: Phase 1 driven in a browser — four fixes the tests couldn't catch.** Ran the whole
slice headlessly against `pnpm dev` (import both config shapes → pick/reorder → add → advance →
jump → check in → reload → export → wipe → re-import), plus the malformed-config and
wrong-file-type error paths. The slice held on the first drive; what driving it added was four
defects living in the gap between "the event was appended" and "the person can tell what
happened":
1. **Zero-step import dropped the video provenance** — the picker guarded the whole `bvSource`
   behind `steps.length > 0`, so unchecking every node produced a plain time-option with no
   record it came from a video. `bvSource` is now always committed; empty `steps: []` just means
   "no step sequence" (`stepProgress` already returns `undefined` for it).
2. **The board's `⋯` verb row collapsed on every advance** — `run()` calls `closeForms()`, so
   walking steps meant re-expanding each time. New `runKeepingVerbs` preserves `ui.openItem` for
   `advance`/`set-step` only. Matters for Phase 2, where the board *is* the every-50-minutes
   surface.
3. **A blocked link still rendered as an anchor** — `safeHref` neutralized `javascript:` to
   `href="#"`, but the link looked normal and silently went nowhere. New `isWebLink` predicate
   (which `safeHref` now delegates to); non-web links render inert, and the check-in form rejects
   them at capture (`pattern="https?://.*"` plus a JS guard — `type="url"` accepts `javascript:`).
4. **The status line was sticky and mostly unwritten** — a stale message next to a fresh action
   reads as confirmation of that action. `run(input, message)` now *requires* a confirmation, so
   a verb can't be added without one; every verb reports what it did. New `sayInPlace` updates
   the status without a re-render, for validation on an open (DOM-held) form.

104 → 113 tests. Full narrative:
[2026-07-18-1 journal entry](journal/2026-07-18-1-phase-1-browser-verification-and-fixes.md).
Also added `.claude/skills/verify/SKILL.md` — the launch/drive recipe (isolated port and
IndexedDB origin, `playwright-core` against the system Chromium, hash routes, the hidden
file-input trick) so the next in-browser pass skips the cold start.

**Next build steps — the import-first phased plan (ADR-0004, ADR-0005):**
- **Phase 1 — branching-video import + steps + check-ins — ✅ DONE.** The full "import a video,
  walk its steps, attach progress links" loop, on existing calendar cadences:
  - **Parser** (`src/core/bvimport.ts`) — tolerant read of BV's `config.json` node graph,
    separate from the event-bundle parser; handles both branching shows (default-choice spine)
    and the real flat single-video tutorial shape (file-order fallback); `stepsFromNodes`
    resolves each step's video coordinates.
  - **Picker** (`src/ui/picker.ts` + app.ts) — "Import video…" → file-picker → node picker with
    suggested steps preselected, toggle + reorder; commits one `item-added`.
  - **Model** — `BvStep`/`BvSource` in `types.ts`; `bvSource.steps[]`; reducer seeds
    `currentNodeId` at step 1 and `bv-node-advanced` moves it (legacy pre-`steps` bvSource
    tolerated).
  - **Advance verb** (`src/core/steps.ts` `stepProgress`) — `step k/n` chip on the board and a
    "now … · Advance to <next> →" control; a fresh/stale item's `next` is step 1 so advancing
    starts the sequence.
  - **Detail view** (`#item/<id>`, reached from the item name) — metadata, the ordered steps
    with jump ("go here") / advance, the management verbs (done / start / hold / log / cadence /
    archive / **unarchive** — closes UI-flow gap #4's unarchive), and the item's logged-time &
    check-in history.
  - **Check-ins** — `nodeId` on `time-logged` (+ `log-corrected` patch); a link-capture form on
    the detail view attaches a progress link to the current step; a link-only check-in logs no
    minutes (no rollup impact); links must be http(s) — enforced at capture (form `pattern` +
    a JS guard) and at render (`isWebLink`; non-web links show inert, never as a live anchor),
    with `safeHref` as the last line of defence for anything reaching an href.
- **Phase 2 — interval cadence + snooze + live list:** the `interval` cadence kind
  (`everyMinutes`); elapsed due-ness; the `snoozed {itemId, until}` event and its two verbs
  ("skip to next N" / "remind me in 25"); sub-day re-render (on load, on `visibilitychange`, on
  a minute tick) while keeping calendar items day-stable and selection pure. The
  cardistry-every-50-min loop works visually, no sound yet.
- **Phase 3 — foreground reminders + PWA:** manifest + service worker (worklist #5); a
  per-time-option reminder tone; Notification + audio ding on due / snooze-elapsed while the app
  is open.

**Deferred (not blocking the above):**
- **Rest of the item-management verbs** — the detail view now carries done / start / hold / log
  / cadence / archive / **unarchive**; **rename** and **recategorize** still have no UI (the
  `item-renamed` / `item-recategorized` events exist). The detail view is the home for them.
- **Recent-suggestions review** — impressions are being recorded already; the review screen that
  surfaces "shown but never marked" isn't built.
- **YouTube playlist integration** — playlist config, fetch, per-playlist not-yet-incorporated
  counts feeding the Planning section, and importing a video as a time-option (needs the
  API-access design decision below first).

## Provability

**Decided and implemented ([ADR-0001](adr/0001-provable-lite-strict-ts-and-property-tests-no-rust-core.md)):**
strict TypeScript + `fast-check` property tests on the pure core, no Rust/WASM. Validated in
practice, not just in theory: the first property test written (`isDue`, in
`src/core/cadence.test.ts`) immediately caught a real bug on its first real run — not in the
implementation, but in the test's own arbitrary (`fc.date()` can generate an `Invalid Date`
unless `noInvalidDate: true` is set, which threw inside `.toISOString()`). Fixed and confirmed
stable across 5 repeated runs with different random seeds.

## Supply chain

**Decided and implemented ([ADR-0002](adr/0002-npm-supply-chain-discipline.md)):** install
scripts blocked (`.npmrc` + `pnpm-workspace.yaml`'s `allowBuilds`), exact-pinned dependencies
verified against the live registry to be ≥30 days old, `pnpm audit` + OSV-Scanner in CI, a
license allowlist (extended beyond git-redundancy's Rust-crate list after checking real
transitive deps — `Python-2.0`, `BlueOak-1.0.0`, `CC-BY-3.0`, each verified via `pnpm why`), an
SBOM via `anchore/sbom-action` (Syft) after two npm-ecosystem CycloneDX tools both failed in
practice against pnpm, and Renovate configured with a 14-day `minimumReleaseAge` for ongoing
updates. See the ADR for the two dead ends (`@cyclonedx/cyclonedx-npm`, `@cyclonedx/cdxgen`)
and why each was reverted.

## Ranked worklist (2026-07-08 review, easiest → hardest)

From a post-scaffold review session with Ryan; work through in order:

1. ~~**Fleet backup** — `gr create` so cycle-in is redundant on acer+tenx, not GitHub-only.~~
2. **Renovate app install** — Ryan-only (his GitHub account): https://github.com/apps/renovate
   scoped to `cycle-in`. Until then `renovate.json` is inert — no onboarding PR exists, so the
   app is not installed.
3. ~~**Minor code notes**~~ — absorbed by #6: `Impression.acted` no longer exists (derived),
   the 30-day question dissolved into calendar-month semantics.
4. **Privacy constraint** — record that practice data must never land in this public repo
   (rules out naive git-backed sync *here*; a separate private `cycle-in-data` home on the
   fleet is the natural fit). Feeds the sync decision; noted here, full ADR when sync lands.
5. **PWA manifest + service worker** — phone home-screen install + offline shell; watch the
   `/cycle-in/` base path and cache-update strategy.
6. ~~**Event-log data model**~~ — **core implemented 2026-07-08 (evening)** per
   [ADR-0003](adr/0003-append-only-event-log-core.md), after a design deliberation with Ryan
   that settled cadence semantics (strict calendar periods, Monday weeks), due-at-time for
   timed items, the category-balanced selection algorithm (config max, default 10; even split
   on a fresh day shifting toward less-logged categories; day-seeded randomness), one-shot
   bumps, and backfill-with-"early". The IndexedDB event store and the export/import bundle
   both landed 2026-07-10 — this item is fully closed.

## UI-flow gaps (2026-07-08 second pass; core-level ones closed by ADR-0003 the same evening)

Found by re-walking the described flow against the docs and the then-current
`src/core/types.ts`. Status after the ADR-0003 core landed:

1. ~~**General promote/demote-cadence flow**~~ — `cadence-changed` event **and** the UI verb
   ("Change cadence…" inline form) both built.
2. ~~**"Bump priority for tomorrow" missing from the model**~~ — `priority-bumped` event,
   one-shot for `forDate`, expires with the day.
3. ~~**Calendar-day vs 24h-elapsed**~~ — strict calendar periods (daily / Monday-start week /
   calendar month); timed items due *at* their time. The drift is gone; tested.
4. **Item-management view** — mostly closed by the Phase-1 detail view (`#item/<id>`: done /
   start / hold / log / cadence / archive / **unarchive**); **rename** and **recategorize**
   verbs still unbuilt (their events exist).
5. **Category consistency** — partly addressed: add-item and the picker offer a category
   datalist (pick-from-existing + add-new). A `category-renamed`/`item-recategorized` merge UI
   is still unbuilt.
6. ~~**"Not today"**~~ — `dismissed-today` event; excluded from that day's selection only.
7. ~~**No edit/undo on log entries**~~ — `log-corrected` + `event-retracted` events.
8. ~~**Empty/first-run state**~~ — built with the choices page (2026-07-10): a first-run panel
   with Add / Import video / Import bundle.

## Open questions (deliberately unresolved)

- **Trade-off legibility when cycling something new in** (new 2026-09-18, see the journal entry
  above) — adding a time-option today just adds it; nothing surfaces what it would cost against
  existing categories/goals, or what it might already serve, at the moment of deciding. Whether
  this becomes UI (a cost preview on add-item), a config-level goal model, or stays a manual
  judgment call is unresolved — revisit when the add-item flow or item-source interface next
  gets real design attention.
  - **2026-09-19: sharpened with actual habit-formation research**, not just intuition — see
    [`journal/2026-09-19-1-sustainable-pacing-research-onboarding-and-restart.md`](journal/2026-09-19-1-sustainable-pacing-research-onboarding-and-restart.md).
    No fixed onboarding-pace rule is evidence-backed (the real range across studies is
    18–254 days to form a habit, highly individual) — a systematic review of simultaneous vs.
    sequential habit-building found no consistent winner either way, which argues *for* the
    observability-first approach already implicit in the balance board/history views rather
    than against it. Two new, still-undesigned surfaces this points at: (a) new items starting
    small (minutes, not the category's full ambition) plausibly matters more than how many get
    added at once; (b) **nothing today models "time away"** — a gap after a real disruption
    (e.g. vacation) shouldn't read as a broken streak needing to "catch up," per both Lally's
    finding that single lapses don't erase habit progress and the "fresh start effect"
    literature on returning after a break being a *good* re-engagement moment. Relevant
    whenever the interval/snooze work (ADR-0005, Phase 2) gets real design attention.
- **No behavioural risk-heuristic tool wired in** (was ADR-0002 decision 9; recorded here rather
  than as an ADR, because "we haven't done this yet" is a gap, not a decision). Socket.dev or
  equivalent analyses what a *new* package version does — new network calls, filesystem access,
  obfuscation, maintainer changes — and is the only remaining thing that could flag an
  in-progress compromise on publication day, which advisory databases structurally cannot.
  Free for open-source projects. Deliberately deprioritised on 2026-07-18 after
  [ADR-0008](adr/0008-age-gate-dependency-admission.md)'s 14-day install-time quarantine
  closed most of the same window at zero added surface — a third-party GitHub app with repo
  read access is itself supply-chain surface. That trigger ("revisit if the age gate is
  shortened") fired when ADR-0015 cut the gate to one day. The stance reviews of 2026-10-31 and
  2026-12-16 kept it deferred anyway: `trustPolicy: no-downgrade`, blocked build scripts and
  signature checks cover much of the same ground. **Revisit when a compromise reaches a version
  range we use** (Ryan, 2026-12-16).
- ~~git-redundancy still tag-pins its Actions~~ **Done 2026-12-16** (git-redundancy #1): all 16 pinned
  to SHAs, so the fleet now matches [ADR-0013](adr/0013-pin-actions-to-commit-shas.md).

- **Import/step model sub-questions** (from ADR-0004) — _resolved during Phase 1:_ `showId` is a
  slug of the show title (`slugify`); a check-in reuses `time-logged` + `nodeId` (no dedicated
  `check-in` event). _Still open:_ multi-video shows (per-node `videoId` vs one `masterVideoId`
  — the step shape carries both, works, but no UI showcases mixed videos yet); whether non-BV
  time-options should also expose ad-hoc steps (the model would allow it); and whether the
  flat-tutorial implied-`end` (from the next step's `start`) is worth surfacing in a player.
- **Interval/reminder sub-questions** (new 2026-07-17, from ADR-0005) — snooze boundary
  (relative `now + interval` for v1 vs clock-aligned :00/:50/…); quiet-hours so interval items
  don't ding overnight; whether interval items also honor an `atTime` window; the reminder-tone
  asset (a bundled set vs user-supplied). Cross-device: a snooze/interval clock is device-local
  by nature — syncing snoozes is probably unwanted (noted, not solved).
- **YouTube playlist access from a static site** (new 2026-07-10) — the Data API can read
  *public* playlists with just an API key (which is per-fork config and visible client-side —
  quota abuse is the risk to think through), but *private* playlists need OAuth. Decide the
  v1 shape (public-playlists-only with an API key is the simplest honest start) when the
  YouTube build step comes up.
- **Cross-device sync model** — still open but **demoted by ADR-0003**: any transport that
  can union two event sets works; the privacy constraint (worklist #4) rules out naive
  git-backed sync in this public repo.
- **Category-coverage view** — Ryan settled the main-page part (per-category day/week/month
  attention shows inline on the choices page, plus a category-focus view); whether a separate
  richer dashboard is also wanted stays open.
- ~~**Ranking precedence**~~ — settled by Ryan 2026-07-08: held → bumped-for-today →
  timed-and-due → category-balanced untimed due (inverse attention) → "early" backfill. See
  ADR-0003.
- **Archiving vs. cycling off** — model distinguishes them (`item-archived` vs a normal
  period rollover); UI still needs to expose both verbs distinctly.
- **Socket.dev or equivalent** — flagged in ADR-0002 as a real gap (catching an in-progress
  compromise, not just a disclosed CVE); not wired in this round.

## Log

### 2026-07-10 (evening) — choices-page mockups, direction B chosen, real UI built

Two organization-level mockups (list-first "practice ledger" vs category-first "balance
board") as dev-server-only pages in `prototypes/` — Ryan rejected the Artifact route and
set the convention: prototypes live in the repo. He picked **B completely**. `src/ui/`
now implements the real choices page against the event store: balance bar, strip, category
panels, every verb, add-item, focus view, first-run state, impressions, Planning empty
state. Demo seeding removed from `main.ts`. UI-flow-gap items #4 (partially — archive verb
exists, management view pending), #8 (first-run) advanced. Full detail:
[`journal/2026-07-10-3-choices-page-ui-direction-b.md`](journal/2026-07-10-3-choices-page-ui-direction-b.md).

### 2026-07-10 (later) — export/import event bundle

`src/core/bundle.ts`: deterministic serialize (deduped, `(at, id)`-sorted — same event set,
byte-identical export), envelope-validated parse (newer-version events import losslessly;
malformed bundles get human-readable errors), `unionEvents`. Demo page grew Export/Import
buttons with an inline imported-N-of-M status. 42 tests (round-trip, determinism,
two-device-merge, and self-import-idempotence properties among the 11 new). Full detail:
[`journal/2026-07-10-2-export-import-event-bundle.md`](journal/2026-07-10-2-export-import-event-bundle.md).

### 2026-07-10 — week-start config, MIT license, IndexedDB store, YouTube scope

Restored the missing GitHub remote (`origin`) in this checkout — fleet remotes only until
now, though GitHub was already at the same commit. Made the week's start day a config value
(`CycleConfig.weekStartsOn`, default Monday), decided MIT (Ryan's pick), built the IndexedDB
event store (first "next build step" — async, idempotent-by-event-id appends,
`fake-indexeddb` vetted per ADR-0002 for its tests), and recorded the new scope: the
fork-and-configure goal, the "I = the user" terminology convention, YouTube playlist
integration, and the main-page Planning section (per-playlist not-yet-incorporated counts).
31 tests passing. Full detail:
[`journal/2026-07-10-1-week-config-license-idb-store-and-youtube-scope.md`](journal/2026-07-10-1-week-config-license-idb-store-and-youtube-scope.md).

### 2026-07-08 (later still) — pushed, CI fixed, confirmed live

First push (`69b87ba`) failed before any job ran — GitHub's validation error, fetched directly
rather than guessed: the OSV-Scanner reusable-workflow job needs `actions: read` +
`security-events: write`, which the workflow's top-level `permissions: contents: read` denied
by default once set at all. Fixed in `b0d7bc5`. Next run got further but `build + test` and
`supply-chain` both failed at Node setup: pnpm 11.5.3 requires Node ≥22.13, workflow had 20
pinned — invisible locally since this machine runs Node 24. Fixed in `01b69af` (workflow →
Node 22, `package.json`'s `engines.node` corrected to match reality). Also enabled GitHub Pages
itself via the API (`build_type: workflow`) since it had never been turned on for this repo.
Third push: all four jobs green. Confirmed the site is actually reachable, not just that the
deploy step reported success — `curl`'d the live URL and its JS bundle directly (both HTTP
200). Full detail: [`journal/2026-07-08-4-ci-fixes-and-live-verification.md`](journal/2026-07-08-4-ci-fixes-and-live-verification.md).

### 2026-07-08 (scaffolding session) — repo stood up, verified, and documented

Ryan created the empty public GitHub repo (`git@github.com:randallard/cycle-in.git`, `main`
default) and asked to get it squared away to start working. Scoped to **structure only, data
layer stubbed** (the sync decision stays open) and **plain TS + vanilla DOM, no framework**.

Built: Vite + TS strict + ESLint (`typescript-eslint` `strictTypeChecked`) + Vitest +
`fast-check`, wired per ADR-0001. Hit and resolved a real supply-chain snag along the way (see
ADR-0002): `@cyclonedx/cyclonedx-npm` failed outright under pnpm's `node_modules` layout;
its replacement `@cyclonedx/cdxgen` turned out to need a native binary + a Java component that
timed out downloading; settled on `anchore/sbom-action` (Syft) instead, which needs no npm
devDependency at all. Both dead ends were reverted and verified back to a clean, working state
before moving on — never left in a broken intermediate state.

Verified end-to-end, for real, not just assumed: `pnpm install` (zero install scripts run, one
reviewed-and-blocked exception logged in `pnpm-workspace.yaml`), `pnpm lint`, `pnpm test`
(including catching and fixing the `fc.date()` arbitrary bug above), `pnpm build` (confirmed
the GitHub Pages `base: /cycle-in/` path is baked correctly into the built `dist/index.html`),
`pnpm audit`, and the license-allowlist command — all green. GitHub Actions tags
(`actions/checkout`, `pnpm/action-setup`, etc.) were checked against the live GitHub API rather
than assumed, since several had moved past what training-data knowledge suggested.

Migrated this docs set from `~/Development/work/cycle-in/` (README, PROGRESS, journal,
ADR-0001) per the sub-repo convention `work/README.md` codifies — a real code repo lives as a
sibling top-level directory, never nested in `work/`. `work/cycle-in/` itself is retired as
part of this same change; see `work/README.md`'s updated row.

### 2026-07-08 (later) — flow rounded out + provability tier decided

Follow-up design conversation (not yet building). Landed on three distinct object types
(items / log entries / impressions) instead of one, since "log time spent, maybe against a
category, maybe against an item, maybe never suggested at all" doesn't fit an item-only model.
Added: hold/release (pin an item regardless of cadence), archiving as distinct from a normal
cadence-driven cycle-off, start-without-done, duration/reps/notes/link on a log entry, the BV
"advance to next node" flow (parse the imported config's node graph, let Ryan pick the next
node to surface), and a BV onboarding/review screen (what's imported vs. not yet pulled in).

Searched the codebase for "provable" per Ryan's ask — it originates in git-redundancy
(ADR-0001/0002: Rust, functional core/imperative shell, proptest, Kani), and home-fleet
(ADR-0001) explicitly inherits that bar; judicial-institute-notebook-cms's
`Engineering-Strategy.md` is the TS+React variant (Rust backend + strict-TS frontend). All
three pair "provable" with Rust somewhere. cycle-in has no Rust and (per branching-video's
precedent) was heading toward zero-build vanilla JS — a real fork, not a template to copy.
Raised it as a question; **decided: strict TS + property tests (`fast-check`), no Rust/WASM
core** — see [ADR-0001](adr/0001-provable-lite-strict-ts-and-property-tests-no-rust-core.md).

Cross-device sync (phone + other devices) was raised as the one open question that reshapes
the whole architecture — **left explicitly open**, still the blocking next step above.

### 2026-07-08 — effort opened

Ryan described the idea via `/new-work`: cycle old skills (e.g. piano, low frequency) and new
skills (e.g. cello, regular frequency) through a "what to do now" view. Seeded from (a)
branching-video's bookmarked/curated videos via its new Export-All JSON bundle, (b)
categorized/sub-categorized items so category-level neglect is visible over time, and (c) a
custom list of standalone reminders not tied to any video. Modeled as a branching-video-style
static GitHub Pages repo — confirmed during the interview that a static site can't read
browser bookmarks directly, so the bundle-import path is the right ingestion mechanism rather
than trying to read bookmarks live.
