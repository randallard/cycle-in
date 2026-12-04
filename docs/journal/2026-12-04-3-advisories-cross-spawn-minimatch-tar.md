# 2026-12-04 (3): advisories cleared (cross-spawn, minimatch, glob, tar)

The C3 PR (#53) went red on `ts supply chain` and the OSV scan. Nothing in C3 caused that: advisories
published since `main`'s last green run hit our dev tooling, so `main` itself fails the same gates.

**What `pnpm audit` found:** 1 critical, 17 high and 4 moderate advisories.
- **cross-spawn 7.0.6** (under eslint): Windows batch-file command injection, critical. Fixed in 7.1.0.
- **minimatch 11.0.x** (our existing `minimatch@10` override): three advisories, fixed in 11.0.8.
- **glob 14.0.x** (the `glob@13` override): one moderate, fixed in 14.0.6.
- **tar 7.5.21** (our pin from 2026-09-18): 16 advisories, symlink escapes and header parsing. They
  are fixed only on the 8.x line, the last in 8.0.2.

**Fix** (`9f63f5a`, `pnpm-workspace.yaml` overrides): cross-spawn, minimatch and glob stay on their
majors with raised floors. tar becomes the third bounded cross-major exception (`>=8.0.2 <9`), beside
the glob and minimatch ones from 2026-10-31. Its only consumers are node-gyp and pacote under
license-checker. They read the installed tree, and our gates never extract a tarball, so the jump
doesn't reach anything we run. The licence allowlist passing on tar 8 confirms that. Everything
resolved within the 1-day age gate: cross-spawn 7.1.2, minimatch 11.0.9, glob 14.0.7, tar 8.1.1.

**Checked locally:** audit clean, signatures (306 packages), the licence allowlist, lint, casts,
116 unit tests and 10 e2e, all on `main` plus the fix. OSV couldn't run here, because the docker
socket on tenx needs sudo, so CI's OSV job is its check.

## Next
1. Merge this PR, then rebase #53 (C3) onto `main` so its CI goes green.
2. The same fix in branching-video.
