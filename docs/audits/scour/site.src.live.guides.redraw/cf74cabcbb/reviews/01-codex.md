## A redraw request can draw after teardown
- where: site/src/live/guides/redraw.ts:6 (redraws)
- scenario: Stop the helper with no pending frame, then invoke its returned request callback. It queues and runs draw despite teardown. The helper should ignore requests after stop regardless of whether a frame was pending.
- evidence: read
- severity: low
- fix: site/src/live/guides/redraw.ts
- size: function
- cause: no stopped state
- confidence: sure

## The Three.js frame loop drives hover voices
- where: site/src/live/guides/three.ts:264 (demo frame callback)
- scenario: Leave the pointer still while a part moves underneath it. Every frame raycasts and may cue, fade, or rise a voice after rendering. CLAUDE.md requires demo frame loops to sync, probe, and draw only.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: design
- cause: hover transitions run from the frame callback
- confidence: sure

## Sparse instance lists read another instance's pose
- where: site/src/live/guides/three-render.ts:80 (drawThree)
- scenario: Draw only instance 3 of a field using instances = [3]. The pull writes its pose at column row 0, but the matrix writer reads row 3 and falls back to a rest pose. A reordered list can instead swap poses among instances.
- evidence: read
- severity: low
- fix: site/src/live/guides/three-render.ts
- size: line
- cause: instance ID used as packed pull row
- confidence: sure

## Returning to the React demo can restore a hover the pointer already left
- where: site/src/live/guides/react-stage.tsx:156 (Card)
- scenario: Hover a card, switch focus away so the loop starts fading its hover voice, then leave the card during the focus fade. The pointer-leave handler skips that fading voice. The loop still owns its pending rise and brings the hover back on focus even though the pointer is elsewhere.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: design
- cause: shared fade state for pointer leave and focus settling
- confidence: sure

## Stopping the React guide leaves its readouts in the host
- where: site/src/live/guides/react.ts:29 (run)
- scenario: Start the guide in a host, then call its returned cleanup. React unmounts asynchronously, but the empty React host and the old counters stay in the DOM. Calling run again in that host appends a second set. Live's own replaceChildren masks this for the guide page.
- evidence: read
- severity: low
- fix: site/src/live/guides/react.ts
- size: line
- cause: only React-owned content is unmounted
- confidence: sure

## Stopping the in-order guide leaves the report and inert controls in the host
- where: site/src/live/guides/in-order.ts:103 (demo setup)
- scenario: Start the guide in a host and call its returned stop. The mix, animation and handlers stop, but the report, slider and button remain visible. Running again appends another report. Live's own replaceChildren masks this for the guide page.
- evidence: read
- severity: low
- fix: site/src/live/guides/in-order.ts
- size: line
- cause: report wrapper has no registered cleanup
- confidence: sure

## A React card can stay raised after seeking back to its old hover
- where: site/src/live/guides/react-stage.tsx:141 (Card)
- scenario: Hover Channel, move away, then use the panel to seek to a frame when Channel was hovered. While held, move the pointer onto Patch without crossing Channel, which cues a new hover and cuts the recorded leave ahead. Resume playback. Channel's restored voice has no loop end and only Channel's pointer-leave handler fades it, so Channel stays raised alongside Patch.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: design
- cause: restored hover state is never reconciled with pointer ownership
- confidence: sure

## The Three.js guide can keep a historical hover after playback resumes
- where: site/src/live/guides/three.ts:139 (hover seek handling)
- scenario: Rewind to where a part glowed, leave the pointer on the panel, then change an unrelated voice in the panel to branch the tape before the recorded pointer leave. Resume from that point. The restored glow has no end. Every frame skips hover reconciliation because stale is only cleared by canvas pointer events, and the canvas has already received its leave.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three.ts
- size: design
- cause: seek suppression outlives historical playback
- confidence: likely

## Device pixel ratio changes leave a paused Three.js canvas at the old resolution
- where: site/src/live/guides/three.ts:249 (demo resize handling)
- scenario: Pause the demo and move the browser between displays with different device pixel ratios while the canvas keeps the same CSS dimensions. The CSS-box ResizeObserver has no size change to report, and the paused loop supplies no frame. The fit helper therefore never receives the new ratio until some unrelated redraw or resume.
- evidence: read
- severity: low
- fix: site/src/live/guides/three.ts
- size: function
- cause: resize invalidation tracks CSS size only
- confidence: sure

## The scrubber continues to offer a future that a new announcement discarded
- where: site/src/live/guides/in-order.ts:163 (refresh)
- scenario: Run for several seconds before pressing Data loaded, scrub back near the beginning, then press Data loaded there. The announcement branches the tape, but far still holds the old run's maximum. The slider offers those discarded seconds as retained history and seeking into them advances the new branch beyond what has played.
- evidence: read
- severity: low
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: the slider maximum tracks all visited times across tape branches
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 10 findings, files read: 7 -->
