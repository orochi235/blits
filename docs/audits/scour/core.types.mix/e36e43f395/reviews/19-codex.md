## The mix API says fading an arc always skips its exit
- where: src/types/mix.ts:312 (Mix.arc)
- scenario: Cue an arc with a visible exit, sync into the exit and call fade({ over: 100 }). The exit keeps supplying the fading pose, as ArcSpec.exit describes and arcFadePart implements. The Mix.arc documentation says the fade takes it out with no exit, which gives callers the wrong result for this call order.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional fade description
- confidence: sure

## Projection assessment can report uncertainty from a voice that has yet to contribute
- where: src/types/mix.ts:171 (Projection.assess)
- scenario: Project a mix with an exact numeric rest and a voice waiting for an unannounced reply mark. The probe still returns the rest, but doubts marks the channel held because it checks the pending anchor before considering contributions. A caller using the documented least-sure-contributor rule has no way to anticipate this result.
- evidence: read
- severity: low
- fix:
- size: line
- cause: assessment documentation omits unresolved placement
- confidence: sure

## Fading during the first half of the exit blend moves the out mark
- where: src/types/arc.ts:71 (ArcSpec.exit)
- scenario: Give an arc a 200 ms active hold, a 40 ms blend and a 100 ms exit. Fade over 50 ms at 190 ms. The exit is already contributing and supplies the fading pose, but arcMark returns out at 190 ms and keeps coast at 200 ms. The documented exit contract says the fading exit keeps its out boundary, and Mix.arc says coast and out coincide.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/types/mix.ts
- size: function
- cause: early cut clamps out even when the exit is already visible
- confidence: sure

## The seek documentation describes a grid write as a branch edit
- where: src/types/mix.ts:508 (Mix.seek)
- scenario: Seek backward before a recorded cue and assign mix.grid = 20. The future cue still replays because the grid write overlays the recorded grid without cutting the tape, as Mix.grid documents. A caller following Mix.seek's stated exceptions can expect this write to create a new branch and therefore mispredict which cues will play.
- evidence: read
- severity: low
- fix:
- size: line
- cause: branch exception list predates grid overrides
- confidence: sure

## The fixed-step option omits the reduced-motion override
- where: src/types/mix.ts:60 (MixOptions.stepMs)
- scenario: Configure reduce: true and stepMs: 10 on a mix with a stateful patch. After an initial probe, sync and probe again 30 ms later. stepOf disables the interval and the patch runs once with reduced-motion dt, instead of running the three intervals the option's documentation promises. A callback using the documented fixed dt to count steps gets a frame-dependent count.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stepMs contract omits reduced-motion frame stepping
- confidence: sure

## A dropped ungridded mix returns Infinity from next
- where: src/types/mix.ts:385 (Mix.next)
- scenario: Create an ungridded mix on a transport, sync and drop it, then call mix.next(100). The public contract says an ungridded mix returns 100, but nextFrameAt returns Infinity before checking the grid. A host scheduling a wake by next needs the stopped-mix exception documented there.
- evidence: read
- severity: low
- fix:
- size: line
- cause: next documentation omits dropped mixes
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 6 findings, files read: 2 -->
