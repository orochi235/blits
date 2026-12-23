## A recorded transport grid overrides a member grid held after a seek
- where: src/engine/time/grid.ts:181 (gridMarkOf)
- scenario: On an initially ungridded shared transport, record a 40 ms transport grid at mix time 500 and a later host call at 800. Seek back to 200 and give one member a 25 ms grid. Play to 550, while the later call still lies ahead. The member samples on the transport's 40 ms cells as soon as the 500 call replays. Its held 25 ms cells should win until the hold ends, as they do before the transport call.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: transport precedence ignores whether the member mark is held
- confidence: sure

## The next-frame query skips an upcoming grid write on the tape
- where: src/engine/time/grid-set.ts:147 (nextFrameAt)
- scenario: Start a taped mix on a 100 ms grid, record a write to a 20 ms grid at mix time 150, and seek back to 125. After the clock resumes at rate 1, ask next at the host time corresponding to 125. It asks only the restored grid line and schedules for mix time 200, skipping the replayed write at 150 that starts a new sample there.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: only already-applied grid marks enter the deadline calculation
- confidence: sure

## Writing the current grid size cannot restart its cells
- where: src/engine/time/grid-set.ts:113 (writeGrid)
- scenario: Start with a 100 ms grid, sync to mix time 150, and assign mix.grid = 100. The public setter says writing counts cells from the time the clock stands at, so the sample should move from 100 to 150 and the next boundary should be 250. The equal-size check returns before setting or taping the new origin.
- evidence: read
- severity: low
- fix: src/engine/time/grid-set.ts
- size: function
- cause: equality compares size without resolving the default origin
- confidence: sure

## A bare transport loses the grid it needs when it reverses
- where: src/engine/time/grid.ts:151 (GridLine.shed)
- scenario: Start an empty transport on a 100 ms grid, sync to mix time 100, set its grid to 50, and sync to 150. With no history, that sync sheds the original mark. Set rate to -1 and sync until the clock reads 80. The transport still reports 50 because recordedAt falls back to the first surviving mark even before its start. The original 100 ms grid should apply before 100 on the documented bare reverse clock.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/time/transport/transport.ts
- size: design
- cause: trimming assumes the retention floor cannot move backward
- confidence: sure

## A seek can restore a dropped member with its untaped grid still held
- where: src/engine/time/grid-set.ts:171 (heldLines)
- scenario: On a taped shared transport, leave a future call, seek back to 200, and give a member a new 25 ms grid while the transport is ungridded. Advance to 250, drop that member, then seek to 225. The seek drops overlays only on current members before it restores the dropped member. At 225 the restored member still samples on the untaped grid held from 200, though the seek should restore its recorded grid.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts, src/engine/history/seek/seek.ts
- size: function
- cause: overlay cleanup excludes members that the seek can restore
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 5 findings, files read: 2 -->
