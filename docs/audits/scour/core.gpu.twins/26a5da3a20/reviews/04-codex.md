## A narrow linear easing ramp can pass the f32 check while its progress rounds across most of the ramp
- where: src/gpu/strays.ts:89 (pointsStray)
- scenario: Use a CSS linear easing with a rise from 0 at 0.75 to 1 at 0.7500000596046448, the next f32 value above 0.75. Both stops pack exactly and the endpoint checks pass. Sampling one quarter of the way into the ramp gives 0.25 on the CPU, while a GPU progress input rounded to 0.75 gives 0. The eligibility check should reject a ramp that differs by this much.
- evidence: read
- severity: low
- fix: src/gpu/strays.ts
- size: function
- cause: segment comparison ignores rounding of progress when the stops stay distinct
- confidence: sure

## Two held angles can pass the role check and flip the sign of their contribution
- where: src/gpu/facing.ts:41 (anglesPart)
- scenario: Blend held degree angles 170 and -177 in one role on an angle sum channel. With weights 0.3000001 and 1, the CPU's result is just below +180 degrees. The GPU's weighted angle rounds to +180 and its sum wraps that to -180. The three tested weight ratios all give results comfortably short of the wrap, and the pair is far from an antipodal tie, so the channel stays on the GPU. A crossfade can pass through these weights.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts, src/gpu/eligible.ts
- size: design
- cause: fixed weight probes miss crossings of the signed angle cut
- confidence: sure

## An antipodal staggered fade compares weights with the fade-in removed
- where: src/gpu/facing.ts:66 (misordered)
- scenario: Cue held angles 0 and 180 in one role, with the same named stagger and equal base weights. Give the voices linear fade-ins of 1000 and 1000.00001 ms. While the subject is partway into both fades, the CPU weights differ beyond the tie threshold, but the f32 fade durations are equal and the GPU treats the weights as tied. At gain 1 the caller supplies two equal weights with fade-in omitted and multiplied set to false. The GPU uses the equal-weight angle even though the CPU takes the path set by the heavier member.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/facing.ts
- size: function
- cause: antipodal eligibility ignores each subject's fade-in at unit gain
- confidence: likely

## A same-frame refold can erase earlier paged GPU meetings
- where: src/gpu/met.ts:20 (keep)
- scenario: With history and a store, fold a long-lived spring over several frames so its meetings coalesce. Drop a registered subject after the latest fold and force another fold in that same frame, for example by invalidating and re-registering the same list. The drop increments the epoch, so keep replaces the coalesced entry by sequence number and loses its earlier firstSeq. Seek to the previous folded frame. The spring's earlier meeting is now missing, so a read or untimed change can treat the subject as unprobed.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts
- size: function
- cause: same-sequence replacement discards a coalesced history interval
- confidence: sure

## A persistent runner retains checks for every transient shader it overlaps
- where: src/gpu/twins.ts:275 (Twins.evidence)
- scenario: In development, keep an early shader voice alive and repeatedly cue and retire fresh shader patches that overlap it on the same channel. Every overlap creates a different runner-ID string in the early runner's map. Retiring a shader and collecting its runner leaves that string and its check behind, so the retained checks grow with the lifetime number of transient shaders.
- evidence: read
- severity: medium
- fix: src/gpu/twins.ts
- size: design
- cause: combined checks have a weak key only for the lowest-numbered runner
- confidence: sure

## Twin checks miss a confirmed mismatch when two cues of one shader swap phases
- where: src/gpu/twins.ts:148 (elsewhere)
- scenario: In development, overlap two cues of the same shader patch on one subject. Give both positive weights and make the shader's WGSL return 2 while its JS returns 1. First sample at phases 0.25 and 0.75, then seek the individual handles so that their phases swap. Both cues moved and the mismatch persists, but the stored places use only the shared runner ID and phase. The swapped sample has the same set of places, so the check never confirms while the cues hold there.
- evidence: read
- severity: low
- fix: src/gpu/twins.ts, src/gpu/side.ts
- size: function
- cause: mismatch confirmation identifies cues by shared runner
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/met.ts
src/gpu/numbering.ts
src/gpu/reasons.ts
src/gpu/strays.ts
src/gpu/twins.ts
src/gpu/unread.ts
<!-- done: 6 findings, files read: 7 -->
