# 2026-12-23 (2): the design pass, a category's page

It followed what Ryan had already chosen for the board and Add item, so it was built and then shown, without drawings.

- **What's due comes first,** in the board's own rows. Its time is one line above: today, this week, this month.
- **What's in a category under it is on its page too,** as it is on the board. *Music* on the board had three things due and
  its own page listed one, since the other two are in *Cello*.
- **Done today** and **On other days** are quiet lists under it.
- **What's changed once in a while is behind a button:** *Name and place…*, sharing, handing over. They were all open at
  once: a label, *Put under*, a name, and three buttons, between the list and the history.
- *Name and place* asks in plain words: what's it called, is it part of something bigger, what kind of thing is it.
- *Log time…* on the category asks how many minutes and what you did. A group and tags are under More.

Sharing a category (ADR-0060) and handing it over (ADR-0061) still take only what's in that category itself.

`src/ui/category.ts` has the parts that aren't rows. A test checks every word is backed over a photo, folded and with each
form open.
