## A negative ball radius admits subjects on the general path but excludes them on lanes
- where: src/engine/mix/signals/bound.ts:286 (inBound)
- scenario: Resize a `within` ball from r=2 to r=-2 and advance a frame. With a weight of 1 at the center, the general path still reads and applies the signal because it squares the radius. The lane query rejects the negative radius and leaves the center at zero. A projected general read also squares the negative radius.
- evidence: read
- severity: low
- size: function
- cause: membership testing loses the sign of the radius
- confidence: sure

## A finder is called again when the same frame refills its lanes
- where: src/engine/mix/signals/bound.ts:328 (runBounded)
- scenario: Cue a laned finder-weighted voice and a laned voice driven by a `level`. Probe, change the level, and probe again without syncing. The level change forces a refill and the bounded fill calls the host finder again. The public finder contract calls for one answer per frame. A finder consuming a prepared list on its first call can return an empty list on the refill and incorrectly lose the first set of subjects. A role member reaches the same issue through `meetBound`.
- evidence: read
- severity: medium
- size: function
- cause: lane fills bypass the frame-stamped finder result
- confidence: sure

## A nested probe can overwrite the indices a bounded fill is still visiting
- where: src/engine/mix/signals/bound.ts:340 (runBounded)
- scenario: An around-weighted lane finds two numbered subjects A and B. While filling A, its patch probes a separate subject. Probes during a fill use the general path, where a second voice with a finder can make its first finder call of the frame. If that finder writes two indices into the existing shared buffer, the outer fill resumes at the second index from the finder instead of visiting B. B can retain an old pose or be zeroed as if it left the ball.
- evidence: read
- severity: medium
- size: function
- cause: the fill holds a shared query buffer across user callbacks
- confidence: sure

## The clipping check uses the previous sample's loop pass
- where: src/engine/mix/signals/bound.ts:208 (check)
- scenario: A looping bounded signal enables a wider region on pass 1 using `setting.pass`. When a scheduled check falls on the frame that enters pass 1, before the voice's regular sampling, the diagnostic supplies the pass left on the setting by the previous read. It can miss the clipping on that frame. A signal that narrows its region on pass 1 can instead trigger a false warning and permanently disable subsequent clipping checks.
- evidence: read
- severity: low
- size: function
- cause: diagnostic settings reuse the last sampled pass
- confidence: sure

## Watching balls can take exponential time for shared signal dependencies
- where: src/engine/mix/signals/around.ts:16 (eachBall)
- scenario: Build a chain of `input(read, of)` signals where each signal can select either of the preceding two signals based on the subject, starting with two around signals. A single weight read takes one branch at each node. Qualifying the voice for lanes walks both dependency branches and revisits each shared node on every path, so a few dozen levels can stall the first probe despite only a few dozen distinct signals and two balls.
- evidence: read
- severity: low
- size: function
- cause: the dependency walk does not track visited signals
- confidence: sure

## An around signal shared across mixes is clipped using the receiving mix's positions
- where: src/engine/mix/signals/bound.ts:99 (confine)
- scenario: Plot the same subject at x=0 in mix A and x=10 in mix B. Use A's `around({ x: 0, r: 2 })` as a voice weight in B. The signal itself reads A's positions and returns 1, but B automatically bounds the voice over its own positions and suppresses the signal entirely. Wrapping the same signal in a plain forwarding function makes the voice contribute.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/around.ts
- size: design
- cause: carried balls track geometry without tracking its source mix
- confidence: sure

## An overshooting around easing returns weights outside the signal range
- where: src/engine/mix/signals/around.ts:87 (around)
- scenario: Use a CSS linear easing with outputs [0, 1.2, 1]. At half the radius, calling the around signal produces 1.2 even though signals promise values from 0 to 1. Composing it with `share(near, 1, 2)` then gives the last member 0.8 instead of the full weight it gets at input 1.
- evidence: read
- severity: low
- size: line
- cause: the easing output is returned unclamped
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts

<!-- done: 7 findings, files read: 2 -->
