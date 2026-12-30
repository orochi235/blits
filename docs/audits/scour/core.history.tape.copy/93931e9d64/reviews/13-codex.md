## Timing throws when placing a pinned start with frame-based catch-up
- where: src/engine/history/tape/placed.ts:77 (standingCopies)
- scenario: Make a mix with history and `catchUp: 'frames'`. Sync, cue a voice starting at a future host time, change the mix rate, and call `timing(handle)` before syncing again. The rate change makes the pin need placement. The placement copy has neither history nor a reference to the live frames, so the Mixer constructor rejects the inherited catch-up option. Timing should return the start under the new rate. The pinned-start rate-change sequence is covered without frame-based catch-up in test/timing.test.ts.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/placed.ts, src/engine/history/tape/ahead.ts
- size: line
- cause: placement transport omits live frame source
- confidence: sure

## Read-ahead samples a sibling before its recorded pre-read call
- where: src/engine/history/tape/ahead.ts:77 (playAhead)
- scenario: On a taped transport with mixes A and B, probe A in a frame and then write an A handle's weight. Next, write a B handle's weight from 1 to 0.5 before probing B, then make another taped call on B. B has a patch whose step accumulates dt times setting.weight. Seek the transport back and project beyond the frame. Replay stops before A's late write and identifies B as still having a pre-read call to play. The projection nonetheless warms B at that stop because moving the frame advanced B's frame counter. This spends B's steps at weight 1. Its recorded read at the same sample time should spend them at 0.5.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: frame movement overrides the per-mix replay read phase
- confidence: sure

## Archived debugger reads can include a motion set made after the frame's probe
- where: src/engine/history/tape/inspect-page.ts:90 (inspectPage)
- scenario: On a mix with a history store and lanes disabled, probe a tween in the frame at 40, then set its subject's position at that voice time after the probe. Advance without probing that subject so the change is still pending and the frame pages out without motion rows. Prepare time 40 and read it through the watch entry. The inspection uses the live motion with a cut bearing the temporary transport's clock identity, so the pending set looks like a change from a different transport. That bypasses the same-frame read-order check and can show the new position. Reading the restored frame on the original transport excludes the late set.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/cut.ts, src/engine/history/tape/project.ts
- size: function
- cause: detached archive cut uses a different clock identity
- confidence: likely

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->
