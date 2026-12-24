# Contributing to cycle-in

Thank you for being here. You don't need to write code to help.

## The easy ways

- **Tell us what got in your way.** [Open an issue](https://github.com/rk-cycle-in/cycle-in/issues/new/choose).
  A place where you got stuck or confused counts as a bug.
- **Suggest something.** Say what you were trying to do, more than how you'd build it.
- **Comment on a decision.** One marked **Proposed** in [`docs/adr/`](docs/adr/README.md) is still open.

Leave out anything private: screenshots show your items. **More → Demo mode** hides what you
mark. Never attach a backup file, since it holds everything you've logged.

## How decisions get made

1. An idea is talked through in the open, wherever it comes up.
2. If it's going ahead, it's written as a story in [`docs/stories.md`](docs/stories.md). A decision that's
   hard to undo gets a **Proposed** ADR, open for comments for about a week.
3. Ryan, who maintains cycle-in, decides, and the ADR says why.

Chat and streams are for thinking out loud. If it isn't written down here, it isn't decided.

## Changing the code

**For anything bigger than a small fix, open an issue first,** so you don't build something that won't fit.

[`docs/SETUP.md`](docs/SETUP.md) gets it running from a fork. Before you open a pull request:

```bash
pnpm lint && pnpm test && pnpm casts
pnpm e2e                            # needs Chromium: pnpm exec playwright install chromium
python3 scripts/docs-hygiene.py     # if you changed the docs
```

- **Look at it in a browser,** at a phone's width too. Passing tests don't show that it works.
- **Logic goes in `src/core/`,** with no clock, network or page in it, and gets a test.
- **A change to something a quick start walks through** updates that quick start too.
- **A new dependency** needs a reason. There are none in the shipped app today, and we like that.
- One thing per pull request.

The full conventions are in [`project-conventions`](.claude/skills/project-conventions/SKILL.md).

**Using AI is fine;** much of cycle-in is written with Claude. You're responsible for what you send: read it,
run it, and be able to say why it's right.

## What to expect

One person maintains this in spare time. You'll hear back, though it may take a week or so. A comment
after that is welcome.

## Licence

cycle-in is [MIT](LICENSE-MIT) or [Apache 2.0](LICENSE-APACHE), whichever suits the person using it.
Unless you say otherwise, what you contribute is licensed the same way.
