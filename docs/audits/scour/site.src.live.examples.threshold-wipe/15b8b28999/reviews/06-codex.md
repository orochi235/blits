## Stopping the burst demo leaves its canvas mounted
- where: site/src/live/examples/burst.ts:67 (demo setup)
- scenario: Stop the mounted demo while keeping its root, then mount it again in that root. The old canvas stays visible alongside the new one. The canvas also stays behind when setup returns after a null 2D context.
- evidence: read
- severity: low
- size: line
- cause: canvas removal never registered with demo teardown
- confidence: sure

## Stopping the crossfade demo leaves its dots and switch button mounted
- where: site/src/live/examples/crossfade.ts:52 (demo setup)
- scenario: Stop the demo while keeping its root. Its dots retain their last pose and its switch button remains visible after its listener is removed. Mounting again in that root adds a second row and switch.
- evidence: read
- severity: low
- size: line
- cause: row and button removal never registered with demo teardown
- confidence: sure

## Bursts and the canvas stay at the old time during a debugger seek on a paused stage
- where: site/src/live/examples/burst.ts:100 (demo frame)
- scenario: Let a burst become visible, pause with the stage's Pause button, then seek in the debug panel to before it began. The mix seeks but the canvas keeps displaying the old sparks until the stage resumes. The only paint is in the frame loop that the stage has stopped.
- evidence: read
- severity: medium
- size: function
- cause: no paint listener on mix seeks
- confidence: sure

## Rewinding before recorded clicks can leave the burst click limit exhausted
- where: site/src/live/examples/burst.ts:93 (canvas click handler)
- scenario: Make 32 clicks within a few seconds, seek to before the last few, then click again. The future bursts are absent from the restored mix, but still count against the limit. The click that would start a new branch is refused, and the canvas stays unable to accept a new burst until the oldest counted entries age out.
- evidence: read
- severity: medium
- size: design
- cause: click quota counts entries retained for tape replay as current-branch clicks
- confidence: sure

## A debugger seek leaves the crossfade dots and switch label stale on a paused stage
- where: site/src/live/examples/crossfade.ts:94 (demo frame)
- scenario: Switch to Pulse, let it play, pause the stage, and seek in the debug panel to before the switch. The dots and the button still show Pulse's state because both updates happen only in the stopped frame loop. The click handler already uses the restored Wave state, so the stale label can advertise the opposite of the action a click takes.
- evidence: read
- severity: medium
- size: function
- cause: no paint or label listener on mix seeks
- confidence: sure

## Repeating the sequence restores the opening speed instead of preserving the playback speed
- where: site/src/live/examples/sequence.ts:168 (demo frame)
- scenario: Set the named mix's rate to 2 during a pass through its public Mix API and let it wrap. Seeking to the opening restores its recorded rate of 1, so the next pass initially plays at 1. The whole-score looping rule in CLAUDE.md calls for a rate write after the seek.
- evidence: read
- severity: low
- size: line
- cause: score wrap seeks without reapplying the playback rate
- confidence: sure

## Restoring a threshold mode brings back a mix whose debug entry and GPU side were closed
- where: site/src/live/examples/threshold-wipe.ts:245 (choose)
- scenario: Change from hardMix to linearLight, then seek back through the debug panel. The transport restores the old hardMix mix and the demo displays it, but the panel cannot list that active mix again. With WebGPU, regrid also gets its permanently closed GPU side, so the restored mode falls back to probing every cell on the CPU.
- evidence: read
- severity: medium
- size: design
- cause: mode changes permanently close mixes still reachable through history
- confidence: sure

## Mode switches accumulate threshold mixes while the transport is paused
- where: site/src/live/examples/threshold-wipe.ts:299 (demo frame)
- scenario: Let the wipe run for a few seconds, press its own Pause button, then keep alternating modes. Every switch adds another mix and sweep over 12,800 cells. The frame loop prunes only by horizon time, which stays earlier than the paused position. It keeps the old picks indefinitely even after the transport forgets older paused frames at that position.
- evidence: read
- severity: medium
- size: design
- cause: pick retention ignores frame expiry at a fixed mix time
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 8 findings, files read: 8 -->
