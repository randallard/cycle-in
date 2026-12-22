# 2026-12-22 (7): S3, sharing a whole category

Built to ADR-0060.

- **On a category's page:** *Share this category…* says what's in it now, that later items go too, and which
  categories under it don't, before anything is shared.
- **On the Sharing page:** *Ryan shared all of House, 2 items*, one card with one yes. The category box is
  filled in with its name. An item they already have asks by itself.
- **The rule is in one place.** After every change, and after every sync, `shareFollowUps` works out what
  should follow from how things are now: an item in a shared category is shared, unless you stopped it, and
  an item added to a category you said yes to joins yours. So Add item, the QuickStart, a video, a move, a
  rename or an import can't miss it. The status line says what was shared.
- **The warning,** *House is shared, so this will be too*, shows as a category is typed, and before a tap in
  the QuickStart.

## Found while building

- **Add item with "house" made a second category** beside House, while the warning said it would be shared.
  Add item, importing a video and accepting an offer now match a category whatever its capitals, as the
  QuickStart and Change category already did.
- **The same item added twice** (two devices of one person each taking in a new one) reset what had been done
  on it once their backups were merged. The first one now stands.

## Known limits

- *No thanks* to a category is for the items in it then. One added later asks again.
- An imported backup's items aren't warned about first. They're shared at the next change, and named then.

## Tests

Random moves, stops and additions: only an item that has been in the shared category is ever sent, no other
category's name is, and it settles in one step. Two browsers share, accept, add later, and stop.
