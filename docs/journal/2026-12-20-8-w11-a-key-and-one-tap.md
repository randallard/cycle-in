# 2026-12-20 (8): W11, a key and Publish in one tap

Parts 2 and 3 of W11 together (Ryan's choice), on `share-the-files` with part 1, all as ADR-0046 has it.

- **Adding a key** is offered under a post's preview: **Add a key…** gives the steps, with a link to
  GitHub's new-key page filled in (owner, Contents read and write, 90 days). GitHub's page can't be told
  the repository, so a step says to pick it. A classic key is refused, since it reaches every repo.
- **It's checked before it's kept:** cycle-in reads the site repo with it. A key that can't is refused
  with the reason. Kept in `localStorage` under `cycle-in.site-key`, with the repo it was saved for, so it
  never follows the site to another repo. Not in the log, so not in a backup (a test checks).
- **Not kept at the site's own address** (ADR-0053): where cycle-in and the site's pages share a host, it
  says why and offers nothing.
- **Publish** with a key: the post and its photos in one commit on `main` (blobs, a tree on top of main's,
  a commit, then the branch moves, never forced; once more if main moved meanwhile). Recorded only once
  GitHub has taken it, with the commit's id in `post-published`'s new `commit` field.
- **Refused:** nothing is recorded; the reason shows, and GitHub by hand opens under it. A 401 says the
  key may have expired. **Forget this device's key** is there too.
- GitHub's API answers pages from other sites (`access-control-allow-origin: *`, checked 2026-12-20), and
  the security policy already allows `https:` connections.

Tested against a stand-in for GitHub, not the real thing yet. 358 unit and 315 e2e pass.

**Next:** Ryan tries it with a real key, then the quick starts (O11 and O13).
