## A backdated fade can silence the arc by selecting an enter that already left

- where: src/engine/marks/arcs.ts:61 (arcFadePart)
- scenario: Without history, cue a 100 ms enter followed by an open active, sync at 150, and call fade({ at: 50, over: 300 }). The enter has already retired. The fallback evaluates the current clock at 50 again, which still reads 50 at rate 1, so only the removed enter gets weight and the visible active cuts to zero. The fade should use the part still available.
- evidence: read
- severity: medium
- size: function
- cause: fallback reclassifies the original fade time
- confidence: sure

## An arc can survive crossing its backward completion edge between frames

- where: src/engine/marks/arcs.ts:183 (settleArcs)
- scenario: Cue a 1000 ms active at time 0, sync at 50, set the arc rate to -1, then sync at 60 and ramp to +1 over 200 ms. The local clock drops from 40 to -10 before returning to 40 at time 260. Syncing at the bottom retires the arc, but syncing directly at 260 leaves it playing. The backward crossing of zero should complete it in either frame sequence.
- evidence: read
- severity: medium
- size: function
- cause: backward completion checks only the sampled clock position
- confidence: sure

## A missing active part lets an explicitly shortened enter keep animating during the hold

- where: src/engine/marks/arcs.ts:30 (segments)
- scenario: Cue an enter with a 300 ms patch that varies throughout its pass and set its duration to 100, omit active, and set hold to 300. At local time 200 the enter plays the patch's 200 ms frame. The documented missing-part behavior holds the preceding part's last frame, which here is the frame at the enter's 100 ms boundary.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: design
- cause: the extended weight segment also leaves the child clock running
- confidence: sure

## A throwing velocity callback leaves a partially cued arc

- where: src/engine/marks/arc-cue.ts:140 (cueArc)
- scenario: Cue and probe a tagged function patch whose velocity callback can throw. Cue an arc whose enter layers contain an ordinary patch followed by a fresh, named spring replacing that tag on the probed subject. Preflight accepts the part specs, but replacement reads the old patch's velocity when installing the spring. If it throws, the arc owner and the already installed enter layer remain visible to the caller even though arc() threw before returning the handle.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/replaces.ts
- size: design
- cause: replacement callbacks run after the arc starts committing its voices
- confidence: sure

## Canceling an unplaced cue hides its recorded end

- where: src/engine/marks/marks.ts:87 (markOf)
- scenario: With history enabled, cue a voice anchored to the out mark of an open arc. While the anchor is unresolved, cancel that voice with fade({ over: 0 }). Cancellation records a finite doneAt and the voice keeps its infinite start. The early return omits its end from marks(), even though canceled cues are supposed to publish their end without a start.
- evidence: read
- severity: medium
- size: function
- cause: the finite-start guard also gates a recorded end
- confidence: sure

## An arc reports a scheduled out after its predicted backward end

- where: src/engine/marks/arcs.ts:275 (arcMark)
- scenario: Cue a 200 ms active at time 0, sync at 50, reverse the arc at rate -1, and schedule fade({ at: 150, over: 0 }). Its clock will return to zero at 100 and retire there. Before that sync, marks reports end at 100 and out at 150 because the scheduled cut is compared only with doneAt once the arc is already done. An out that cannot happen should be omitted as soon as the earlier end is known.
- evidence: read
- severity: medium
- size: function
- cause: scheduled out ignores the predicted natural end
- confidence: sure

## A backward arc stays live when a ramp stops exactly at zero

- where: src/engine/marks/arcs.ts:183 (settleArcs)
- scenario: Cue a 1000 ms active at time 0, sync at 50 and set its rate to -1, then ramp from -1 to 0 over 100 ms. The arc settles exactly at its local zero at time 150. If the next sync is at or after 150, the clock has zero heading and the arc never resolves done, even though its backward run reached the completion edge.
- evidence: read
- severity: medium
- size: function
- cause: backward retirement discards the direction of a stopped clock
- confidence: sure

## Releasing a paused arc can backdate its completion to when it paused

- where: src/engine/marks/arcs.ts:146 (release)
- scenario: Cue an open active with no exit, sync at 100, set the arc rate to 0, and keep syncing the mix until 300. Release the arc. The new local end is 100, so markTime dates completion to the first time the clock read 100. The arc was still held open through the pause. Its end should be stamped when the release takes effect, whether at the call or on its wake frame.
- evidence: read
- severity: medium
- size: design
- cause: release records a local boundary without its effective mix time
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 8 findings, files read: 3 -->
