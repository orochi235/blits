## Resuming inside a multi-step frame can rewrite the inputs of a step the seek already replayed
- where: packages/rapier/src/frames.ts:220 (FrameLog.record)
- scenario: Use a 10 ms step and sync at 0 and 40 ms, with a drive whose force changes over time. Seek to 20 ms, then sync so the mix advances to 30 ms without a tape call in between. The seek used the 40 ms frame's force for steps 1 and 2. The new 30 ms frame is inserted before the 40 ms frame, so the replacement range is empty and no prefix is made. On a subsequent replay from the initial world copy, steps 1 and 2 now read the 30 ms force. Those steps should keep the force already used in the restored world.
- evidence: read
- severity: medium
- size: function
- cause: prefix preservation only runs when a frame is removed
- confidence: sure

## Loading paused holds puts them beyond host-time eviction
- where: packages/rapier/src/frames.ts:84 (FrameLog.restore)
- scenario: Keep a history-backed simulation paused at one mix time and sync it until old hold records have been paged. Prepare an evicted numbered frame from that pause with a store that returns all records, as the store contract allows. Every old hold is inserted into bySeq with host -Infinity. Further paused syncs skip every reloaded record in forgetPaused, and forgetHolds cannot age them out while mix time stands still. Repeated preparations during a long pause make the retained in-memory history grow with the length of the pause.
- evidence: read
- severity: medium
- size: design
- cause: paged hold records lose host-time eviction metadata
- confidence: sure

## An authored cue replayed after seeking before it can stay parked throughout playback
- where: packages/rapier/src/holds.ts:81 (Authored.hold)
- scenario: With a history store, cue a short simulation-role animation on a body whose simulated voice is weighted out. Let it finish and age out of memory so Authored parks its handle. Prepare and seek to before the cue, then sync forward across it. The seek's revive sees the handle as done. Ordinary tape redo restores the cue through the mix without calling Body.cue again, and hold only scans voices, so the now-playing handle stays parked and its authored poses do not hold the Rapier body.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: function
- cause: parked holds are revived on seeks and branch picks only
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/frames.ts
packages/rapier/src/holds.ts
packages/rapier/src/index.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts

<!-- done: 3 findings, files read: 6 -->
