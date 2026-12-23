# 2026-12-23 (42): design pass on posts and your site (cycle-in's side)

Next in Ryan's design pass (journals 40, 41). Ryan gave this session posts and your site (O11, O13, W);
the tenx session has the research site flow. Branch `design-posts` (worktree
`~/Development/cycle-in-wt-design-posts`, from `55e6064`).

**Ryan chose:** cycle-in's side first (start your site, the post form, the preview, saved posts, post
details); the published site itself (cycle-in-site) is a pass of its own, later. And for the preview,
two numbered steps.

**Found** (headless Chromium, 390 and 1280 wide; a made-up item, site `someone/my-cycle-in`):
1. The preview ended in six buttons of nearly equal weight (Open GitHub to commit, I've committed it,
   Edit, Save for later, Cancel, Add a key…); only two are the way to publish, and they come in order.
2. The preview's date was the raw timestamp (`2026-12-23T13:51:18-08:00`); an empty body read *none*.
3. *Add photos* was the browser's bare file box ("Choose Files · No file chosen").
4. The item's post lists said *on your site* and *saved posts* in lower case, with ISO dates; post
   details said *Published 2026-12-23*; the log's *create post* was lower case.
5. *Start your public site* reads well step by step; *(optional)* sat on a line of its own.

**Built:**
- **Preview:** 1. *Open GitHub. It opens with the post filled in: press Commit changes there.* with
  **Open GitHub to commit**; 2. *Come back here once it's committed.* with **I've committed it**.
  Once GitHub is opened, I've committed it becomes the primary button (`PublishUi.opened`, set by
  `publish-opened` after the click, so the link still opens; cleared by a new Preview). Edit, Save
  for later and Cancel are quiet links below. The photo and too-long paths end in the same step 2;
  with a key, the GitHub-yourself details hold the same steps.
- The date reads *Dec 23, 2026, 2:35 PM* (the file keeps the full one); with no body, no Notes row.
- **Add photos…** is a button, like Background's Upload.
- *On your site*, *Saved posts*, dates like *Dec 23*, *Published Dec 23*, *Create post…*.
- *Your name on posts (optional)* on one line.
- CSS: the steps' new spacing and button size are scoped to `.publish`, since Sharing and the key form
  use `.pub-steps` too (tenx's catch); `.pub-steps` itself is as it was.
- e2e: the publish test checks the steps' primary button moving, and reads the new date.
  425 unit, 411 e2e (light, dark, pixel) pass.

No ADR: what is published, and when it's recorded (ADR-0042), are unchanged.

Ryan passed it on his phone (preview on :10003) and approved the commit and PR.

**Next:** the site itself (cycle-in-site), if Ryan wants it; the tenx session has the research site
flow.
