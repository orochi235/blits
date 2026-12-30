## A growing cyclic output log retains a reference to its shorter baseline frame
- where: src/engine/history/host-equal.ts:28 (pairOutputPrefix)
- scenario: A checkDriver scene returns a cumulative event log whose first entry links back to the log, using the cyclic output shape supported by the checker tests. When the next frame appends an event, the prefix comparison accepts the back-reference and drops the root pair. Baseline reuse leaves the first entry pointing to the previous, shorter frame. The checker can report a difference against an equivalent fresh output for the longer frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: reused prefix nodes retain references to the previous array root
- confidence: sure

## Rewinding before the first setting.keep call leaves the voice in state-keeping mode
- where: src/engine/history/census.ts:111 (voiceFields)
- scenario: A voice first calls setting.keep partway through playback. Seek or project back to a frame before that probe. The census treats keeping as host state, so the flag survives and the record clock can use the last rebuild as the start of a fade that originally counted from the cue. docs/TODO.md identifies the failing seek test for this sequence.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/history/seek/seek.ts
- size: design
- cause: the first transition to keeping state has no replayable frame
- confidence: sure

## A seek retains a stagger maximum raised by subjects first met later
- where: src/engine/history/census.ts:157 (voiceFields)
- scenario: Play the staggered motion in the pagedPast fixture in test/values/motion/motion-edges.test.ts, then prepare and seek to an earlier frame where fewer subjects had been met. The kept latest delay makes the rewound mix report a different inert state from straight play at that frame, as the existing failing test records.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: latest stagger delay is treated as host state across rewind
- confidence: sure

## A driver output serializer can hide output changes or throw during comparison
- where: src/engine/history/host-equal.ts:81 (equal)
- scenario: In the checker test's callable-output pattern, return a plain record with a changing value field and a shared toJSON callback that returns a fixed summary. The snapshot fallback retains the callback. The checker calls it and compares the summaries, missing the value difference. If one run omits toJSON, comparing in the other direction can throw at toJSON.call(b) instead of reporting a field difference.
- evidence: read
- severity: medium
- size: function
- cause: the platform geometry shortcut also invokes callbacks on plain output data
- confidence: sure

## A cumulative driver log containing maps or sets loses prefix sharing
- where: src/engine/history/host-equal.ts:50 (equal)
- scenario: Use checkDriver's cumulative log mode with one Map or Set per event, using the collection output supported by its tests. Each comparison puts temporary spread arrays in the returned prefix pair map. Baseline reuse looks up those arrays as snapshot nodes, fails every time, and retains a separate backing array for each frame. A log growing by one event per frame retains quadratic array storage.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: synthetic collection traversal arrays escape into the snapshot identity map
- confidence: sure

## A historical motion read can inherit a later retroactive edit through an older queued change
- where: src/engine/history/then.ts:33 (sampleThen)
- scenario: Use the linear tween and timed edits from test/values/motion/laws/changes.test.ts. Start at zero, queue a tween to 100 at voice ms 100, sync to 150 without probing the subject, then add a set to 50 at voice ms 75 and probe at 160. That probe commits both edits in voice-time order. Project back to 150. The set is excluded by its later frame stamp, but the tween was first committed using the set's pose as its starting value. The projection can return 75 where reading the tween without the later set gives 50.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/chain.ts
- size: design
- cause: a first-committed stretch carries its predecessor's pose without that predecessor's frame dependency
- confidence: likely

## Files read

src/engine/history/census.ts
src/engine/history/host-equal.ts
src/engine/history/then.ts

<!-- done: 6 findings, files read: 3 -->
