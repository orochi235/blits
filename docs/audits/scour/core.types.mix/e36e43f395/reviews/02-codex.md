## NumberChannel permits numeric keys that trace cannot look up
- where: src/types/trace.ts:65 (NumberChannel)
- scenario: A pose declared as `{ 0: number }` with a sum channel at key 0 allows `trace.of(subject, 0)`. The mixer collects the key as the string "0" via Object.keys, and trace's type assertion leaves the argument a number at runtime, so the lookup throws that the channel does not exist.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: line
- cause: numeric key is asserted to be a string without conversion
- confidence: sure

## Trace grid limit describes points but checks intervals
- where: src/types/trace.ts:9 (TraceOptions.grid)
- scenario: A sampled trace over 0 through 1000000 with grid 1 passes the guard because the quotient equals 1000000, then includes both endpoints for 1000001 points despite the documented refusal.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: line
- cause: point limit is checked against interval count
- confidence: sure

## Kit accepts symbol channels that the mixer silently omits
- where: src/types/channel.ts:52 (Kit)
- scenario: Declare a pose with an enumerable unique-symbol key holding a number and give that key a sum channel. Kit accepts it, but the mixer builds its channel list with Object.keys. Even a rest-only probe omits the symbol and returns undefined where the pose type promises a number.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: design
- cause: the mapped key domain includes symbols while runtime enumeration is string-only
- confidence: sure

## Transport marks still lists announcements owned by a dropped mix
- where: src/types/transport.ts:93 (Transport.marks)
- scenario: A mix on a transport announces a mark in the future, then the transport drops the mix. Querying the mark's window still returns the announcement from that mix. Drop removes the member and its score index entries, but listedAll appends announcements from all slots without checking membership.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: announcement listing ignores the owning mix's slot
- confidence: sure

## Mix.sync promises a throw when the host clock goes backward
- where: src/types/mix.ts:211 (Mix.sync)
- scenario: After sync(100), call sync(90) without rebase. A caller relying on the documented exception never gets one because transport.syncAt automatically rebases and accepts the lower timestamp.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: public contract predates automatic rebase on clock regression
- confidence: sure

## Mix.blend accepts replaces even though every such call throws
- where: src/types/mix.ts:168 (Mix.blend)
- scenario: A host passing a shared VoiceSpec subset with replaces set can call blend with it in TypeScript. The implementation throws before cueing any member, because a blend cannot replace voices. The blend spec should exclude the rejected field.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: omitted VoiceSpec keys leave replaces available
- confidence: sure

## Mix.pose presents an unfilled output buffer as a complete pose
- where: src/types/mix.ts:281 (Mix.pose)
- scenario: For a required vector channel such as position, pose().position is typed as the vector, so TypeScript permits indexing it. The empty-pose factory initializes that field to undefined, which throws on indexing before a probe.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts, src/engine/mix/mixer.ts
- size: design
- cause: the empty buffer shares the populated pose's return type
- confidence: sure

## Mix.pull promises arbitrary numeric-array channels but assumes registered widths
- where: src/types/mix.ts:143 (Columns)
- scenario: Make a rest-less channel with last<readonly [number, number]>() and cue a voice contributing [1, 2]. A Float64Array of length two is accepted for that channel, but axesOf falls back to one because last has neither a rest nor a recorded width. The general pull path throws when it sees the two-element value.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/channels.ts
- size: design
- cause: the public type accepts arrays whose widths the column writer cannot determine
- confidence: sure

## Mix.horizon advertises seekable times when history has no tape
- where: src/types/mix.ts:369 (Mix.horizon)
- scenario: Make a mix with history set to { ms: 1000 } and no tape, then sync at 0 and 100. The horizon is finite, but seeking to the horizon throws because history.tape is required. A host treating the finite horizon as the documented seek capability exposes a scrubber that fails on every seek.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: horizon checks history presence while seek also requires a tape
- confidence: sure

## Trace documentation rules out exact fades and rate ramps that it can represent
- where: src/types/mix.ts:320 (Mix.trace)
- scenario: A linear fade in on a constant sum-channel keys voice can produce an exact run with a breakpoint at the fade end. A looping eased keys voice can also produce an exact bent run during its rate ramp. The trace contract says exact output requires no ramp and a fade in already finished, so it directs callers away from supported exact output. Both cases are specified by the trace tests.
- evidence: read
- severity: low
- fix:
- size: line
- cause: documented exactness requirements predate fade and ramp support
- confidence: sure

## Mix.probe promises required rest-less fields even when no voice supplies them
- where: src/types/mix.ts:272 (Mix.probe)
- scenario: A pose declares a required string field label and the kit supplies last<string>(). With no contributing voice, probe(subject).label is undefined, although the type permits calling toUpperCase on it. Folding leaves rest-less fields empty, including after the last contributing voice leaves.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/mix/mixer.ts
- size: design
- cause: the pose return type does not account for absent rest-less contributions
- confidence: sure


## Mix.seek describes rate writes as cutting the recorded future
- where: src/types/mix.ts:350 (Mix.seek)
- scenario: Seek back while later cues remain recorded, then set rate to 1 to resume. The seek documentation says a host call with calls ahead starts a branch, but a rate write invokes steer and retains the recorded cues. CLAUDE.md explicitly identifies the rate-write exception, so the seek documentation can mislead a host relying on a branch to discard future actions.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the branching rule omits the rate-write exception
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 12 findings, files read: 4 -->
