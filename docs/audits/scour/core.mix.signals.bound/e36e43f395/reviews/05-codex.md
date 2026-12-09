## A receiver lane stays stale when a source mix moves a subject
- where: src/engine/mix/signals/around.ts:51 (ballsStand)
- scenario: Use the cross-mix signal pattern in test/engine/mix/signals/around.test.ts with a busy receiver lane and several subjects. After filling the receiver, call source.put to move one subject from the ball's center to outside it, then probe the receiver again at the same time. The receiver can reuse its old nonzero lane value even though a fresh evaluation of its weight reads 0.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/lanes/qualify.ts, src/engine/lanes/lanes.ts
- size: design
- cause: lane freshness tracks the ball coordinates but misses changes to the source positions
- confidence: sure

## A nested live probe can use the outer projection's positions
- where: src/engine/mix/signals/around.ts:81 (around)
- scenario: Enable history with a tape and set lanes: false on a spatial mix. Plot a subject, probe it inside the ball, and then drop it. In a patch on a second mix sharing the transport, while projecting to before the drop, call the original live spatial mix's probe for the dropped subject. Use a wrapped around weight as in test/around-seek.test.ts so no implicit bound hides the result. The live probe can return a nonzero spatial contribution by finding the subject in the outer projection's restored places, although the original live mix has no position for it.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/mix/probe.ts
- size: design
- cause: the spatial copy lookup uses ambient projection context even inside a live read
- confidence: sure

## A projected finder runs separately for every subject
- where: src/engine/mix/signals/bound.ts:204 (inBound)
- scenario: Project one frame of a mix with a within finder that scans the scene and writes all matching indices, then call the projection's probe for each plotted subject. Every subject allocates a buffer for the scene, reruns the finder, and scans the result. A scene-wide finder therefore takes quadratic work across the projection, and a finder whose answer changes on each invocation as in test/engine/mix/signals/bound-state.test.ts can give contradictory memberships within a single projected frame. Finder's contract calls it once a frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: the projection bypasses the shared live cache without providing its own
- confidence: sure

## A stepped around weight is positive at the radius where the API promises zero
- where: src/engine/mix/signals/around.ts:101 (around)
- scenario: Plot a subject at (4, 0) and read around({ x: 0, r: 4 }, { ease: { steps: 1, jump: 'start' } }). The subject reads 1 because equality reaches shape(0), while Mix.around documents 0 at r and beyond. The hand-written comparator in test/engine/mix/signals/around.test.ts also uses the inclusive test, so preserving the tested hard edge calls for correcting the documented endpoint.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: the documented endpoint disagrees with the inclusive easing domain
- confidence: sure

## An interrupted bounded fill loses the list of weights it still has to clear
- where: src/engine/mix/signals/bound.ts:248 (runBounded)
- scenario: A busy bounded lane has nonzero weights for two subjects. The ball moves so only the first remains inside, and a patch or signal callback throws while reading that first subject. After the host handles the error and syncs the next frame, the second subject is still outside. Its lane row can retain its old weight, which weightOf can report after the subject reads the lane, because the aborted fill took the previous lit list out of service before reaching the clearing loop and the next fill empties it.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: the lit list swap commits before the fill succeeds
- confidence: likely

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts
<!-- done: 5 findings, files read: 2 -->
