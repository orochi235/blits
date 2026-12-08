## A zero-width probe channel can overwrite a neighboring sample
- where: src/engine/lanes/pull/probes.ts:191 (noterFor)
- scenario: Put a rest-less `vec(0, last<number>())` after `x: sum()` in a kit and probe while its value is absent. Its zero-width field writes the absence marker immediately past the current half. When noting the first half at a new time, this overwrites the preceding frame's `x` in the second half. The fallback loop does the same write even for a present empty array. The history should preserve both frames' `x` and distinguish an absent channel from a present empty array.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absence marker stored in a zero-width layout
- confidence: sure

## A laned `__proto__` channel writes through the output object's prototype setter
- where: src/engine/lanes/pull/copyout.ts:47 (copier)
- scenario: Use a kit with a computed `['__proto__']` key and a numeric vector channel, cue an eligible voice for it, and probe into a plain `{}`. The laned fold skips the rest initialization that normally calls `ownProto`. Both copiers assign the vector through the inherited setter, changing the output's prototype and leaving it without an own channel property. The output should have an own channel property and retain its original prototype.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: laned copy bypasses prototype-key initialization
- confidence: sure

## An out-of-bound lead voice moves its role later in fold order
- where: src/engine/lanes/pull/gather.ts:65 (gatherRole)
- scenario: Cue a bounded quaternion role member, an independent quaternion voice, and then another member of the first role. Probe a subject outside the lead member's bound and inside the later member's reach. The lane skips the lead entirely, so it composes the role after the independent rotation. The general path returns an empty contribution at weight zero for the lead, so it composes the role before the independent rotation. Rotations around different axes produce different poses in those two orders.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: zero-weight bounded role lead never registers its position
- confidence: sure

## Probe history turns present NaN values into missing channels
- where: src/engine/lanes/pull/probes.ts:183 (noterFor)
- scenario: Probe a subject whose `last<number>()` value is `NaN`, such as an unavailable measurement. The general fold returns the value, but both probe writers store it inline and readback treats it as absence. A later `from: 'current'` read from the whole sample loses the channel. Fixed-width numeric arrays containing a NaN have the same issue.
- evidence: read
- severity: low
- fix:
- size: function
- cause: present NaN collides with inline absence marker
- confidence: sure

## Recording a valid object-valued probe can throw on a callback property
- where: src/engine/lanes/pull/probes.ts:193 (noterFor)
- scenario: A `last<{ label: string; activate: () => void }>()` patch supplies a plain object containing a callback. The general fold accepts the value, but a probe returning a fresh pose records it through `copy`. That reaches `structuredClone` and throws on the callback, so the caller never receives the folded pose. The fallback writer has the same problem.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: strict structured cloning in pose bookkeeping
- confidence: sure

## A NaN first axis suppresses an entire laned replacement contribution
- where: src/engine/lanes/pull/copyout.ts:53 (copier)
- scenario: A laned `color(last())` voice passes its band and writes `[NaN, 0, 0, 1]`. The copier returns an absent channel because it reads the first lane axis as its presence flag. The general fold returns the authored array, including the other three axes. Both copier variants collapse the present contribution into absence.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/gather.ts, src/values/geometry/turns.ts
- size: design
- cause: replacement presence encoded in the first value axis
- confidence: sure

## Probe history retains live references for mutable Map values
- where: src/engine/lanes/pull/probes.ts:193 (noterFor)
- scenario: Probe a subject with a `last<Map<string, number>>()` value containing `['count', 1]`, then update the returned map to count 2 before the next probe. The history writer's `copy` returns a Map unchanged, and the reader returns that same reference. A later `from: 'current'` base reads count 2 even though the recorded probe contained 1. Two samples of a reused Map can likewise both show its latest contents.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/contribution.ts
- size: function
- cause: probe snapshots alias mutable nonplain values
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts

<!-- done: 7 findings, files read: 5 -->
