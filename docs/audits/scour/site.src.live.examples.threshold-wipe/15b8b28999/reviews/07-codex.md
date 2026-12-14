## Stopping the particle burst leaves its canvas mounted
- where: site/src/live/examples/burst.ts:67 (demo setup)
- scenario: Stop the mounted demo and mount it again in the same root → the old canvas and its last frame remain alongside the new canvas. Canvas removal should accompany loop and listener teardown.
- evidence: read
- severity: low
- fix: site/src/live/examples/burst.ts
- size: line
- cause: missing DOM teardown
- confidence: sure

## The particle burst does not repaint on a paused debugger seek
- where: site/src/live/examples/burst.ts:100 (demo frame)
- scenario: Pause the demo with its stage Pause button, then use the debug panel to seek from one automatic burst to another → the existing canvas frame stays visible until the stage resumes. The canvas should show the sought burst while paused.
- evidence: read
- severity: medium
- fix: site/src/live/examples/burst.ts
- size: function
- cause: rendering registered only with the suspended frame loop
- confidence: sure

## Rapid clicks stop producing particle bursts while earlier sparks are already gone
- where: site/src/live/examples/burst.ts:93 (canvas click handler)
- scenario: Click 33 times within ten seconds, including after the earliest 1.2-second bursts have ended → the 33rd click is silently ignored until the first burst ages beyond the history window. The documented click-to-burst interaction should keep working when earlier bursts are no longer playing.
- evidence: read
- severity: low
- fix: site/src/live/examples/burst.ts
- size: function
- cause: the click limit counts historical voices as active bursts
- confidence: sure

## Stopping the crossfade leaves its dots and switch button mounted
- where: site/src/live/examples/crossfade.ts:52 (demo setup)
- scenario: Stop and mount the demo again in the same root → the old dots and a switch with no click handler remain visible beside the live controls. Both elements should be removed at teardown.
- evidence: read
- severity: low
- fix: site/src/live/examples/crossfade.ts
- size: line
- cause: missing DOM teardown
- confidence: sure

## The crossfade does not repaint on a paused debugger seek
- where: site/src/live/examples/crossfade.ts:94 (demo frame)
- scenario: Switch to Pulse, pause with the stage Pause button, and use the debug panel to seek to before the switch → the dots and button still show Pulse until the stage resumes. Both should reflect the sought Wave state immediately.
- evidence: read
- severity: medium
- fix: site/src/live/examples/crossfade.ts
- size: function
- cause: rendering and label updates registered only with the suspended frame loop
- confidence: sure

## Retheme loses recorded brand and Disabled changes when the window blurs after a rewind
- where: site/src/live/examples/retheme.ts:211 (demo frame options)
- scenario: Choose a brand and toggle Disabled, rewind to before those actions with the panel, then leave the window before replay reaches them → the focus settle writes a fade to the restored mix and cuts off the recorded changes ahead. Playback should still reach those changes.
- evidence: read
- severity: medium
- fix: site/src/live/examples/retheme.ts
- size: line
- cause: focus settlement records fades while the tape has future calls
- confidence: sure

## The sequence restores the opening playback rate at each lap
- where: site/src/live/examples/sequence.ts:168 (lap in demo frame)
- scenario: Change the playback rate during a pass and let it loop → the seek restores the opening frame's rate, so the next pass starts at that old speed. The lap should carry the current rate across the seek.
- evidence: read
- severity: medium
- fix: site/src/live/examples/sequence.ts
- size: line
- cause: missing rate write after the loop seek
- confidence: sure

## Rewinding a threshold mode restores a mix that has already been closed
- where: site/src/live/examples/threshold-wipe.ts:245 (choose)
- scenario: On WebGPU, switch from Hard Mix to Vivid Light and rewind to Hard Mix through the panel → restore selects the old mix, whose GPU side was permanently closed. Its channel returns null and the grid probes all 12,800 cells on the CPU. The restored mix is also absent from the panel, and the listed future mix cannot be held once it is off the transport at the sought frame. The old mix should remain usable for GPU folding and inspection throughout its seekable lifetime.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: function
- cause: mix closed at replacement instead of retirement
- confidence: sure

## Threshold mode history prunes choices while their exact frames are still seekable
- where: site/src/live/examples/threshold-wipe.ts:299 (frame history pruning)
- scenario: Pause the transport, switch modes across separate frames, then advance until the horizon reaches that paused timestamp → the pruning lookup selects the latest pick at that time and deletes all earlier picks. The panel can still seek an earlier retained frame at the same timestamp, but the wipe can only fall back to a later mode. An earlier pick should be retained until its last frame is outside history.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: function
- cause: timestamp-only retirement conflates distinct paused frames
- confidence: sure

## Threshold wipe focus settlement cuts off recorded mode changes after a rewind
- where: site/src/live/examples/threshold-wipe.ts:303 (demo frame options)
- scenario: Make two mode changes, rewind to before the second, and switch windows before the tape replays it → the focus settle fades the restored sweep, branches the transport tape, and discards the later mode change. Refocusing should leave that mode change available for replay.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: line
- cause: focus settlement writes to a rewound transport
- confidence: sure

## A failed first WebGPU grid setup leaves its newly created mix open
- where: site/src/live/examples/threshold-wipe.ts:258 (start)
- scenario: The browser supplies a WebGPU device but refuses a WebGPU canvas context → choose creates and cues a named mix, and regrid throws during canvas configuration before the teardown callback is registered. The failure removes the visible demo but skips dropping and closing its mix. Partial startup should release the mix and any grid already created.
- evidence: read
- severity: low
- fix: site/src/live/examples/threshold-wipe.ts
- size: function
- cause: cleanup registered after fallible initialization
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
<!-- done: 11 findings, files read: 8 -->
