# 2026-12-20 (7): W11, share the files

The first part of W11 (ADR-0046), in the order Ryan chose: what publishing does without a key.

Most of it was there: **Save all** already opened the share sheet on a phone. But it was under a button per
file, said nothing about sharing, and stayed silent if it failed, which is likely how Ryan came to save
each file by itself (2026-12-17). Now **Share the files** is the first step where the device can share
these files, and **Save all** where it can't, with one at a time folded away under either. Once shared, it
goes on to GitHub's upload page; if the share sheet refuses, it says so and offers saving.

Chromium limits which kinds of file can be shared, and `index.md` may not be one it takes, so on Android and
on computers expect **Save all**. Not checked on a real Android phone.

Sharing is one function now (`src/shell/share.ts`), used by the backup too.

**Next:** Ryan tries it on their iPhone, then adding a key.
