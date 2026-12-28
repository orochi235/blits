## A seek on the transport can change a detached mix's sampling grid
- where: src/engine/mix/mixer.ts:702 (detach)
- scenario: On a shared transport with a tape and no transport-wide grid, seek back and set one mix's grid to 20 while recorded calls still lie ahead. Drop that mix before replay catches up. Sync the transport twice, then seek back to the first of those two frames, which is still after the drop. The seek releases held grids on dropped members, so the detached mix now reports its old grid and can sample a different pose. Its grid and sampling time should stay as they were at the drop.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/history/tape/copy.ts
- size: design
- cause: the detached clock snapshots the transport grid but shares the mutable member grid
- confidence: sure

## A throwing named stagger loses the blend member index
- where: src/engine/mix/mixer.ts:910 (blend)
- scenario: Blend two patches with a named subject list and a stagger callback that throws while a member is being prepared. The callback runs in cueBlend's namedOf pass after the per-member catch, so blend throws the callback error directly. Its documented rejection shape identifies the zero-based member and preserves the original error as cause.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: function
- cause: callback preparation lies outside member error wrapping
- confidence: sure

## An arc's wake listeners see its stale reduced-motion setting
- where: src/engine/mix/mixer.ts:948 (arc)
- scenario: While an arc with an open hold and a 100 ms blend is active, register an onWake listener that enables the mix's reduce callback and releases that arc. Cue a second arc to trigger the listener. The first arc's release still reads the second cue's cached false value and schedules the exit 50 ms later. The listener runs after the cue is complete and should release using the current reduced-motion setting, with no blend lead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake dispatch precedes restoration of the cue's reduced-motion scope
- confidence: sure

## Files read

src/engine/mix/mixer.ts

<!-- done: 3 findings, files read: 1 -->
