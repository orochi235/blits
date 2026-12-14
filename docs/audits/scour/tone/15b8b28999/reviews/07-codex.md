## Dropping a sound keeps its mix alive through the retained Tone node
- where: packages/tone/src/sound.ts:122 (wire)
- scenario: A host keeps an oscillator for reuse after calling its sound's `drop()` and discarding the driver and mix. The live oscillator remains a key in `latest`, whose value is the dropped sound. The sound's methods close over the host and binding, so the mix and driver stay reachable until the node is released or wired again. A completed drop should release that reference while still preventing a superseded sound from restoring its old base.
- evidence: read
- severity: medium
- size: function
- cause: latest sound entry kept after drop
- confidence: sure

## A short sine bend can disappear from the scheduled curve
- where: packages/tone/src/lines.ts:28 (lines)
- scenario: From time zero, write a 32 ms lookahead on a linear-unit target with a straight keys rise and a four-cycle sine `wave(32, { cycles: 4, depth: { detune: 100 } })` summed onto the same channel. The trace can represent the sine as a single bend. The endpoints and all three quarter samples fall on the same phase, and the straight rise supplies a nonzero error tolerance. The 32 ms span passes the fit check, and only the rise is scheduled. The quarter-cycle peaks between the tested points should still be heard.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, src/engine/trace/trace-plan.ts
- size: design
- cause: fit probes alias periodic bends
- confidence: likely

## A decibel sine can force excessive automation subdivisions
- where: packages/tone/src/drive.ts:252 (drive.write)
- scenario: Automate a decibel parameter with a one-cycle, 100 ms sine wave of 12 dB depth and write from its start over the full cycle. The two endpoints and midpoint are at the wave's center, yet the quarter points swing by 12 dB. The size estimate sees only endpoint-fit rounding, so the subdivision tolerance is orders of magnitude smaller than the promised relative tolerance. The recursion schedules an excessive number of ramps for one short audible cycle.
- evidence: read
- severity: medium
- size: function
- cause: gain size estimated at three equal-phase values
- confidence: likely

## Detaching a native AudioParam can leave a pending jump in place
- where: packages/tone/src/held.ts:27 (hold)
- scenario: Schedule a gain step on a native AudioParam at 0.1 s, then detach its subject at 0.099999 s. The next automation point falls within the Tone workaround's two-microsecond search radius, so the native parameter gets `cancelAndHoldAtTime(0.1)` and holds the post-step value. Detach should cancel that future step and leave the pre-step gain in place. The lasting level error can be the full gain step.
- evidence: read
- severity: medium
- size: function
- cause: future snapping applied to native teardown
- confidence: sure

## Copying a PolySynth can put it on a different audio context
- where: packages/tone/src/sound.ts:134 (remake)
- scenario: Wire a PolySynth constructed in an explicit Tone context while another context is Tone's default, then call `copy()`. The PolySynth constructor is called without the source context. The copy takes the default context even though the same driver still schedules it against the source context's clock. Connecting it to the original's output graph can also fail because Web Audio requires connected nodes to share a context.
- evidence: read
- severity: medium
- size: line
- cause: PolySynth reconstruction omits context
- confidence: likely

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 5 findings, files read: 6 -->
