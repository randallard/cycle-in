# 2026-12-19 (2): the phone run, brought up to date with M6

`e2e-pixel-profile` (journal 2026-12-17-1) was two days behind main. Ryan passed the backup help page
on his phone, and the branch was brought up to #129. Its colour-scheme change now covers M6's tests.

The first full run had one failure, only on `pixel`: M6's "one photo a day" test timed out on an
upload. Pixel draws on a software GPU, about three times slower there (15 s against 6 s), and that
test allowed motion throughout, so its photos faded while it waited. It passed 8 of 8 alone. Motion
is now allowed only for the part that checks the fade's length.
