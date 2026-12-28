## Hosted runners generate invalid WGSL for channels whose names are escaped
- where: src/gpu/hosted.ts:47 (hostRunner)
- scenario: Add a shader writing a numeric channel named `var` to a mix with a warm stand-in kernel. The kernel declares `blits_var` in its output struct, but the hosted runner emits `out.var`. The module fails validation, including when the hosted runner is present but unused. The hosted runner should use the same member name as the struct.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hosted output bypasses WGSL member name mapping
- confidence: sure

## Paged history keeps every seekable GPU drop clock in memory
- where: src/gpu/reads.ts:294 (Reads.read)
- scenario: Use a finite in-memory history window with a store and keep a looping shader weighted by `setting.dt`. Repeatedly drop and redraw the same registered subject, with a recorded frame between drops. Each life adds a clock snapshot. Paging the frames leaves their clock snapshots in memory because pruning is disabled with a store and the sweep preserves drops separated by seekable frames. These snapshots should page out with the frames and be available when a seek loads them.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: design
- cause: drop clocks have no paged representation
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 2 findings, files read: 4 -->
