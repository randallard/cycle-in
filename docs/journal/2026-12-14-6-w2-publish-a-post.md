# 2026-12-14 (6): W2, publish a post

Story [W2](../stories.md), on `w2-publish-a-post` from main after #95 merged. 7561 handed W2 over at
Ryan's request. Ryan: start now, and his own posts go in his own copy made with "Use this template",
so `cycle-in-site` stays the clean template.

**What it does.** Publish… on an item's page (and a small "publish" on any check-in with a note or
link) opens a form: title, tags, video, notes. A check-in starts the post with its note and link;
an item from a YouTube show starts with the show's video. Preview shows the fields and, folded, the
exact `posts/<folder>/index.md`. "Open GitHub to commit" is GitHub's new-file page holding that file
(ADR-0035). "I've committed it" records `post-published { itemId, dir, title, item, entryId? }`
(ADR-0042, Proposed): the item gets an "on your site" panel linking each post, and the check-in a
"published" chip. Cancel and Preview record nothing. With no site yet, Publish offers Start your
public site (O11).

**Built to the site's rules.** `src/core/post.ts` is pure: `checkDraft` (title required, at most
120 characters, 10 tags of 40, a web video, 5,000 characters of notes; tags deduped by slug as the
site does), `postDir` (local date + title slug, `-2`… when taken), `localIso` (the offset kept),
`postMarkdown` (every header value JSON-quoted, which YAML reads back as the same string), and
`newFileUrl`. An item keeps its first post's slug, so renaming doesn't split its page. A post whose
link would pass 7,000 characters opens the editor empty and offers Copy.

**Checked against the real parser.** Beyond the property tests, I cloned cycle-in-site to the
scratchpad and ran 2,809 random drafts (odd Unicode, YAML-looking titles, control characters)
through its `parsePost`: none refused, none read back differently. That isn't in CI; the property
test mirrors the site's patterns instead. Worth a shared fixture if the post format changes.

**Also:** `pagesUrl` now gives `https://<owner>.github.io/` for a user-site repo named
`<owner>.github.io`, as the site's own `sitePaths` does.

**Tests.** 309 unit (6 new), 114 e2e (8 new: no site yet, the full publish with the link's file
checked, a check-in post, a too-long post copied). Mutation: dropping the check-in id from the event
fails the check-in test.

**Next.** W3 (images, location stripped), which W2's preview leaves room for. ADR-0042 waits on Ryan.
