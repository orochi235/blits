## The step warmup skips reads that initialize kept state
- where: src/testing.ts:230 (checkPatch)
- scenario: A patch's at() gets an accumulator with setting.keep(owner, () => ({ n: 10 })), and step() gets the same accumulator with a fallback of { n: 0 } before incrementing it. When a player syncs and probes at 0 before advancing one step, at() initializes the accumulator and the step lands at 11. The checker returns an empty delta at 0 without calling at(), so its one-step run lands at 1 and tests a different state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: observation gating suppresses the callback itself
- confidence: sure

## Packed comparison accepts a change from an object to an array
- where: src/testing.ts:480 (matchesPacked)
- scenario: A patch's state is an instance with a private boolean. It packs true as {} and false as [], and a faulty unpack() always returns a fresh instance with false. The snapshots compare equal because the field is private, and matchesPacked accepts [] against two stable {} encodings because it checks the kind only when both baseline values are arrays. The checker misses the data loss even though pack makes the value observable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stable container kind is not compared
- confidence: sure

## Packed comparison skips a changed branch when its baseline object is shared
- where: src/testing.ts:477 (matchesPacked)
- scenario: A class-backed state packs its two private counters as { left, right }, reusing one { count: 3 } object for both when they are equal. An unpack bug restores left as 0 and right as 3. The repack has independent objects with those values, but the comparison visits right first and skips left because the baseline object was already visited. The checker accepts the round trip.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cycle detection tracks only the first encoding
- confidence: sure

## The initial custom clone check ignores the patch's packed data
- where: src/testing.ts:388 (checkPatch)
- scenario: A stepped patch initializes a class instance with a private counter of 7, its first step sets the counter to 0, and its custom clone always constructs an instance with 0. A correct pack/unpack pair preserves the counter as a number. The packed clone comparison runs on the stepped state, where 0 is correct. The separate check of the initial clone omits pack, so the clone that loses 7 can pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial clone check omits the packed baseline
- confidence: sure

## Keyframe patches with state or step bypass the state checks
- where: src/testing.ts:250 (checkPatch)
- scenario: A caller spreads a keys() patch and supplies a state initializer returning { n: 0 } and a step that increments n, plus a clone that always returns { n: 0 }. This is a typed Patch and the mixer steps it before reading the built stops. The checker skips the warmup and uses the original state callback without capturing its return, so the clone check receives undefined rather than the record's stepped state. A clone that handles undefined and discards n for real records can pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: built-key sampling bypasses both callback instrumentation and warmup
- confidence: sure

## The checker can refuse a class-backed patch that the mix accepts
- where: src/testing.ts:252 (checkPatch)
- scenario: A hand-written Patch class stores its duration in a private field and exposes it with get duration(). The original patch cues normally. checkPatch reads its duration correctly at first, then cues an Object.create(patch, watched) wrapper. When cue reads the inherited duration getter, the wrapper has no private field and the checker reports a cue error.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the instrumentation wrapper changes accessor receivers
- confidence: sure

## The inferred kit drops channels declared by a copied wave
- where: src/testing.ts:402 (openKit)
- scenario: Copy a wave authored without a kit and set the copy's wave to an options object with the same depth channels and a kit containing a channel with a nonzero rest, as the Patch.wave docs allow. checkPatch(copy, { subject }) installs an open channel in the test mix even though wave.kit specifies the channel. The wrapped patch still samples using that wave kit, but the checker never folds it through the channel the patch requires. Checking the copy with its wave kit explicitly uses that channel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inferred channels ignore the wave plan
- confidence: sure

## A patch with a required host can be checked without one
- where: src/testing.ts:63 (CheckOptions)
- scenario: A Patch whose H is { gain: number } reads setting.host.gain. Calling checkPatch(p, { subject }) typechecks, and the checker casts undefined to H and hands it to the callback. The valid callback is then reported as throwing. A required host field, like the one enforced by setting(), would catch the missing test input at the call site.
- evidence: read
- severity: low
- fix:
- size: design
- cause: CheckOptions marks host optional for every H
- confidence: sure

## Files read

src/testing.ts

<!-- done: 8 findings, files read: 1 -->
