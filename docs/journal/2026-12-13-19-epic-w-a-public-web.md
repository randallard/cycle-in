# 2026-12-13 (19): Epic W, a public web people can follow

After Epic T finished (T4, #85), Ryan raised a new story: a public page he publishes chosen items
to, which people can subscribe to by category and maybe tag. He asked whether to use WordPress or
another blog engine, or to build it on GitHub Pages.

**Where it landed** (written up as Epic W in `stories.md`, W1–W7, all Proposed):
- **Own site on GitHub Pages, not WordPress.** It follows R2's pattern: a template repo,
  prefilled-file links, no token in cycle-in. WordPress would mean a server and a stored
  password; it wins only on email and comments out of the box.
- **POSSE:** the site holds the originals; feeds, Bridgy Fed (Mastodon and Bluesky), and share
  links (Facebook, X, Bluesky, Threads, Pinterest, Mastodon) point back to it. Ryan's choices:
  - Instagram is the platform he had in mind. It has no web share link, so the first version offers
    the image and caption to post from the app.
  - X is included as a share link; its API is paid.
- **One public site; one post per publish;** a post is the video, images and notes.
- **Images:** GitHub for now. Phone photos carry GPS, and a file in a public repo is public, so
  cycle-in strips metadata and resizes in the browser **before** upload (W3).
- **Email:** Ryan wants no 100-subscriber cap and his own service for the-lot too.
  - That service (W7) is its own project on the home box, and is not created yet. Mail goes out
    through a relay such as Amazon SES, never from the home connection.
  - The site's email setting chooses the sender, so it starts on Buttondown (W6) and switches later.
- **Forks:** the site template and the "Start your public site" step mean any fork can start its
  own, with the site's address in the person's own log, never in the code.

Facts checked by web search today (to confirm again when built):
- Bridgy Fed follows sites by their feed.
- Instagram's API needs a professional account, and allows 50 posts a day.
- SES is $0.10 per 1,000 à la carte, with new 2026 plans whose rates weren't confirmed.
- Buttondown's tag-filtered RSS sending is in its docs; its free tier and list export weren't
  confirmed.

Numbering note: Epic M is the tenx session's (on branch `m-what-moves-me`), so this is Epic W.
Journals today: this session -18 to -29, tenx -30 to -39.

## Next
1. Ryan reviews Epic W's stories and their order.
2. W1's ADR (the public site is a separate template repo, written with no token), then W1.
3. Creating the W7 service repo waits for Ryan's go.
