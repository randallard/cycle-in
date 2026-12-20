# 2026-12-20 (1): a folder at the old address

ADR-0053 needs the old address to keep a working copy, served from a folder in the `randallard.github.io`
repo. With Ryan's go-ahead, a plain page was pushed there as `moved-test/` and then removed.

- It was served about 45 seconds after the push, exactly as written.
- The account's home page was the same before, during and after.
- It was gone about 50 seconds after the removal, and the repo's files are as they were.

**What this doesn't show:** no project site was ever at `moved-test`. cycle-in's folder has to take over a
path where one used to be. `Test-site-2` is a throwaway site that could show it: turn its Pages off, put a
test folder at its path, check, and put both back.

**Next:** that second test, if Ryan agrees. Then the backups and the organization.
