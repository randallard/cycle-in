# 2026-12-25 (4): A1, pick and change what's offered

The first piece of Epic A ([stories](../stories.md)): one screen where someone sees what they're offered, changes it, and
picks, before any of it is added. The helper will fill this screen in, and research and shared efforts can too.

- **It's S1's page for a list someone handed over,** which is where it can be tried today. That page was all or nothing.
  Now each thing has a tick, and **Change…** for its name, how often and how-to.
- **`src/core/proposed.ts`** holds what's offered and what's been done to it. Property tests: whatever is ticked or changed,
  only what was offered can be added, once each, never without a name, and never over something already here.
- **The questions are Add item's own** (`itemform.ts`), so they can't drift apart.
- **Adding waits while one is being changed,** so a change half made isn't lost.
- **Nothing is written until Add.** Leaving the link and opening it again starts afresh.

**Passed by Ryan** the same day. **Next:** A3, the helper itself, on Ryan's own key.
