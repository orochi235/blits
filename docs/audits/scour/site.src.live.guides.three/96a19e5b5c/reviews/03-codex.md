## The ticker wakes a hidden or paused demo when the panel changes the mix
- where: site/src/live/guides/frame-loop.ts:83 (run)
- scenario: Click Hide, then seek with the debug panel while the hide timer is still pending. The seek stirs the mix, which wakes the ticker and schedules a sync and draw during the simulated hidden interval. The same wake path can restart frames while the stage is paused. Both conditions are supposed to keep the ticker stopped until the demo resumes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional forwarding of mix wakes to a ticker whose stop is temporary
- confidence: sure

## An interrupted slider gesture can leave the sequence permanently held
- where: site/src/live/guides/in-order.ts:170 (onRelease registration)
- scenario: Start dragging the time slider, then interrupt the gesture after it emits an input but before it commits, for example when a touch drag is canceled by the browser. Input sets held, and only a change event clears it. If the gesture is canceled without change, the stage still appears to be playing but stops syncing until another slider change. Cancellation should release the hold and rebase just as committing the gesture does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scrub lifetime has no cancellation path
- confidence: likely

## Restarting the ticker demo while paused drops its opening trip
- where: site/src/live/guides/frame-loop.ts:194 (run startup)
- scenario: Pause the stage, press Run again, then press Play. The paused startup branch skips the initial trip cue, and Play only wakes the ticker. The new run goes straight to sleep at the starting position until Cue a trip is pressed. The initial trip should wait for Play and then run, as it does when starting unpaused.
- evidence: read
- severity: low
- fix:
- size: function
- cause: initialization of the first voice is conditional on playback
- confidence: sure

## A panel seek leaves several paused guide views showing an older frame
- where: site/src/live/guides/in-order.ts:174 (frame registration)
- scenario: Play until the heading is visible, pause the live stage, then seek to the beginning in the panel. The stage loop is stopped, and only the local slider input calls draw directly. The heading, button state and local slider can still show the later frame even though the panel has moved the mix back. The paused React card poses and Three scene likewise retain their last drawn frames. A panel seek should redraw the sought pose without restarting the clock.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx, site/src/live/guides/three.ts
- size: function
- cause: paused redraw is wired only to the local slider
- confidence: sure

## The breathing switch gives the wrong action after replay passes a recorded toggle
- where: site/src/live/guides/react-stage.tsx:204 (BreatheSwitch)
- scenario: Press Stop breathing, seek to before the stop in the panel, then let playback pass the recorded fade again. The seek turns the switch on and the tape replays the fade, but replay does not call onSeek. The button still says Stop breathing after the voice is gone, so the next press cannot restart it. The switch should track the recorded state as it plays forward as well as on explicit seeks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: switch observes seeks but misses replayed voice transitions
- confidence: sure

## An element can keep the transform written by a former React tracking ref
- where: site/src/live/guides/react-stage.tsx:83 (StageProvider track cleanup)
- scenario: Move the tracking ref off a still-mounted element while a lift is applied. Ref cleanup removes the element from the frame loop and drops it from the mix, so no later frame removes the translate and scale. The guide's tracking contract calls for the cleanup to clear the transform it wrote.
- evidence: read
- severity: low
- fix:
- size: line
- cause: tracking cleanup omits its DOM write
- confidence: sure

## The Three scene skips its initial stagger on a late mount
- where: site/src/live/guides/three.ts:136 (initial loop cues)
- scenario: Leave the page open for several seconds before scrolling the scene into view, or press Run again. The three loops are cued with no initial transport sync, so they start at mix time zero. The first animation frame lands at the existing document timestamp and can put every mesh and instance past its initial stagger. The first sync should establish the shared clock before the staggered voices are cued.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shared transport initialized after the loop cues
- confidence: sure

## A hover restored by a seek can leave a mesh glowing after the pointer moves away
- where: site/src/live/guides/three.ts:167 (hover)
- scenario: Hover mesh A, then leave so its glow fades. Seek into the earlier glow and resume from there. Move directly onto mesh B before A's recorded fade would replay. Seeking restored A's voice, but the local release callback was cleared on the original leave. Cueing B branches the tape before A's fade, so A's zero-duration sustained glow can stay lit indefinitely. Changing the hover on that branch should fade the restored voice too.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hover release state lives outside the seekable mix
- confidence: sure

## A stationary pointer can cause the Three demo to branch history during playback
- where: site/src/live/guides/three.ts:268 (frame callback)
- scenario: Seek backward, move the pointer onto the scene, then resume the recorded run with the pointer stationary. A rotating or bobbing part can cross the pointer before the next recorded call plays. The frame detects the intersection change and cues or fades a glow, truncating the remaining recorded calls even though the reader has made no new input since resuming. The drawing loop should leave the recorded run intact.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: drawing feeds automatic hover edits back into the history tape
- confidence: likely

## The Three camera gets an invalid projection at zero canvas width
- where: site/src/live/guides/three-fit.ts:19 (createFit)
- scenario: The stage is still mounted when a layout change collapses its canvas to zero width, and an already scheduled frame reaches fit. The helper sets aspect to zero and the computed field of view to 180 degrees, then updates the projection, producing a singular or non-finite projection for rendering and picking. A zero-width frame should retain the last valid camera projection and skip the unusable draw.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: function
- cause: resize accepts a zero-width viewport
- confidence: sure

## Restarting the Three demo leaves old WebGL contexts alive until browser collection
- where: site/src/live/guides/three.ts:128 (renderer cleanup)
- scenario: Press Run again repeatedly or scroll the scene out and back into view. Each mount creates an independent WebGL context. Cleanup disposes renderer objects and removes its canvas, but does not release the context explicitly. Before collection, repeated restarts can hit the browser's active context limit and evict a context belonging to a still-active view. Cleanup should release the context owned by the discarded renderer.
- evidence: read
- severity: low
- fix:
- size: line
- cause: renderer disposal leaves the owned context to garbage collection
- confidence: likely

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three.ts

<!-- done: 11 findings, files read: 6 -->
