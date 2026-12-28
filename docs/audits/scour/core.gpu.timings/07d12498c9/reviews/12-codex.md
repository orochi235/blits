## Unsampled role weights can flip a held angle across the half-turn cut
- where: src/gpu/facing.ts:40 (anglesPart)
- scenario: Two held degree-angle keys in one role have values 149.999999 and -170 and weights 0.25 and 0.75. The CPU blend is just below +180, while the GPU packs the first value to 150 and lands on +180, which the subsequent short-way fold maps to -180. The three tested ratios land away from the cut on both paths, so eligibility misses the persistent disagreement.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fixed weight samples miss a discontinuous wrap
- confidence: sure

## A channel mismatch is attributed to every runner being checked on that channel
- where: src/gpu/twins.ts:117 (compare)
- scenario: Cue two distinct shader runners into a sum channel, with both contributing on each sampled row. One gives 9 on the GPU and 1 in JS, and the other correctly gives 2 in both. On two different mix times the combined GPU result is 11 and the CPU result is 3. The checker marks both runners as having disagreed and warns for both, though the comparison establishes only a disagreement of the combined output.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: aggregate comparison stored as per-runner evidence
- confidence: sure

## Opposite shader errors can permanently pass the twin check
- where: src/gpu/twins.ts:119 (compare)
- scenario: Two distinct shader runners write the same sum channel with weights of one. The first emits 2 on the GPU and 1 in JS, and the second emits 0 on the GPU and 1 in JS. Their sum agrees at 2, so both checks complete. Drop the second voice and the first still emits 2 against the CPU's 1, but its check will never sample again. A combined match cannot certify either runner independently.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: aggregate agreement completes individual checks
- confidence: sure

## Branching away from a parked cue retains its staged GPU buffer
- where: src/gpu/timings.ts:308 (pruneSent)
- scenario: Register 32,768 subjects, keep one GPU voice running, and cue another GPU voice naming that same list with a stagger of index modulo four. Its level codes meet the 64 KiB threshold and are staged immediately. Seek to before that cue and make a host call that discards the future tape. The dropped cue's voice stays parked with state pending even after its promises settle. Once place removes its block, the fallback in pruneSent treats its old levels as current, so subsequent folds and cues leave the buffer and voice strongly retained. Repeating the sequence accumulates buffers until re-registration or close.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pruning ignores parked voices whose cues have lapsed
- confidence: sure

## A flat easing segment can be rejected as a changed curve when its endpoints round together
- where: src/gpu/strays.ts:48 (pointsStray)
- scenario: Use a keys easing of { linear: [[0, 0], [0, 0.5], [0, 0.50000002], [1, 1]] }. The middle segment is a plateau, so merging its identical outputs at 0.5 preserves the plateau and changes the subsequent ramp by less than 0.00000005. The GPU evaluator handles doubled inputs, but eligibility rejects this curve before comparing outputs even though the change is far below tolerance.
- evidence: read
- severity: low
- fix:
- size: line
- cause: coincident packed inputs treated as a jump regardless of output
- confidence: sure

## Tagged free-color stops bypass the opposite-hue check
- where: src/gpu/facing.ts:106 (facing)
- scenario: Use two screen ink poses as held keys in one role. Take poses showing OKLab colors near (0.65, 0.1, 0.1) and (0.65, -0.1, -0.1), and vary the second hue just to either side of opposition. Screen poses are four-component values with a negative mode tag, so stopOf preserves them, while huesPart interprets the tag as coverage and measures no hue separation. The role shader decodes the tags to visible colors before interpolation, where near-opposite hues can take opposite routes in f32 and f64. The eligibility check should compare the decoded hues as keysPack already does for segments within one patch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: blend-mode tag interpreted as color coverage
- confidence: likely

## Files read

src/gpu/facing.ts
src/gpu/levels.ts
src/gpu/origins.ts
src/gpu/strays.ts
src/gpu/timings.ts
src/gpu/twins.ts

<!-- done: 6 findings, files read: 6 -->
