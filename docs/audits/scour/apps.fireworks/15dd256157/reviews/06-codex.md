## Panel seeks leave sparks at their previous simulation age
- where: apps/fireworks/src/frame.ts:12 (createFrame)
- scenario: Launch a shell, let its sparks spread, then seek back into its burst in the panel. The seek plays no time, so the renderer receives zero elapsed time and cannot reconstruct the earlier particle positions the mix is showing.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sky.ts, apps/fireworks/src/main.ts
- size: design
- cause: incremental particle simulation driven by played time
- confidence: sure

## The showcase never settles its mix when the window loses focus
- where: apps/fireworks/src/main.ts:123 (frame)
- scenario: Switch focus to another window while a shell is rising and the showcase remains visible. Its frame loop keeps playing at full gain. CLAUDE.md requires the demo loop to settle gain over 400 ms before stopping and restore it on focus.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: standalone frame loop without focus settling
- confidence: sure

## Automatic launches can miss a whistle released on the same frame
- where: apps/fireworks/src/launch.ts:115 (tend)
- scenario: Launch six shells manually in a tight volley with automatic launches enabled. If an automatic beat lands on the frame that ends one or more of those rises, the new shell tries to borrow before the frame returns the finished whistles. The shell rises silently even though a whistle is free for its entire rise.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pacing runs before finished rises release their whistles
- confidence: sure

## Controls and instructions become unreachable in a short viewport
- where: apps/fireworks/src/app.css:6 (html, body, #root)
- scenario: Open the show in a short window or zoom until the controls and caption wrap. Once their combined height, gaps and padding exceed the viewport, the sky can shrink to zero and the remaining content still overflows, with scrolling disabled on both the root and the page.
- evidence: read
- severity: low
- fix:
- size: line
- cause: page overflow suppressed with a fixed-height layout
- confidence: sure

## Sparks fall behind the mix after a slow frame or a large panel step
- where: apps/fireworks/src/sky.ts:102 (render)
- scenario: A busy main thread delays a foreground frame by 250 ms while sparks are falling at 1×. The app passes 0.25 seconds to quarks once, but ParticleSystem.update caps each call at 0.1 seconds. The sparks age only 100 ms while the mix and its voices move 250 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an entire mix interval is passed to a capped particle update
- confidence: sure

## The pacer loses launches across a multi-pass jump
- where: apps/fireworks/src/show.ts:103 (pace step)
- scenario: With automatic launches enabled at 2×, a foreground main-thread stall of one second can land the next pacer probe two or three 800 ms passes past state.seen. The catch-up condition only handles an adjacent pass, so intervening beats are skipped instead of each launching a shell.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: catch-up handles only an adjacent pass
- confidence: sure

## Burst pool cleanup compares live nodes with a future booking time
- where: apps/fireworks/src/sound.ts:128 (burstFor)
- scenario: After a rapid volley grows the pool beyond six instruments, book another hit ahead of the audio clock. An old instrument whose ring deadline falls between the current audio time and the scheduled hit passes the idle check and is disposed immediately, potentially clipping its last sound.
- evidence: read
- severity: low
- fix:
- size: line
- cause: disposal eligibility uses the scheduled hit time
- confidence: likely

## Files read
apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts
<!-- done: 7 findings, files read: 7 -->
