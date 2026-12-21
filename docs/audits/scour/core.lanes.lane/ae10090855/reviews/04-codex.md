## A tween mutation during a lane fill preserves the preceding fill's sample
- where: src/engine/lanes/lane.ts:317 (Lane.bareFill, Lane.bareElapsed, Lane.bareSeeks)
- scenario: Play a multi-subject scalar tween with staggered subjects A and B. After both have been sampled bare, have B's custom easing call the tween's set(A, 100, currentVoiceTimeForA) once, as B is sampled after A on a later fill. A's value has already been folded, so the probe of A that triggered the fill reads that value. If a same-time cue then takes the tween's channel off lanes, the handoff cannot recover the value that probe saw. It can apply the queued set on the repeat probe instead of reusing A's first sample for that frame.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/engine/lanes/crowd/bare.ts
- size: design
- cause: Rows become bare before the lane publishes the fill and time that describe them. The stretch watcher calls Lane.fix during the fill, so unbareLane reconstructs A using the old time and stamps it with the old fill. Later settle rejects that stamp against A's actual probe fill.
- confidence: sure

## Files read

src/engine/lanes/lane.ts

<!-- done: 1 findings, files read: 1 -->
