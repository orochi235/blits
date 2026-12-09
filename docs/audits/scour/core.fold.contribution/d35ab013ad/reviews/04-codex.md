## Blank poses move the `__proto__` channel ahead of earlier kit channels
- where: src/engine/fold/blank.ts:29 (blanks)
- scenario: Extend the prototype-named channel case in test/probes.test.ts to `kit({ x: sum(), ['__proto__']: sum() })`. Enumerating `m.pose()` returns `['__proto__', 'x']` because reserving the data property inserts it first. The blank-pose contract specifies kit order, so it should return `['x', '__proto__']`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: prototype-named field inserted before the ordered loop
- confidence: sure

## A keys voice drops numeric stops on the supported `__proto__` channel
- where: src/engine/fold/contribution.ts:262 (keyed)
- scenario: Use the numeric `__proto__` kit from test/probes.test.ts with lanes disabled and cue `keys(100, [{ at: 0, delta: { ['__proto__']: 5 } }])`. The sampling call gives `readKeys` a plain scratch object. Assigning 5 to its inherited setter creates no field, so the fold reads `Object.prototype` through inheritance and passes it to the numeric scale, producing NaN instead of 5.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: function
- cause: track writes use inherited property semantics
- confidence: sure

## A retarget cannot save a numeric `__proto__` channel as its starting value
- where: src/engine/fold/contribution.ts:517 (baseFor)
- scenario: Probe a nonzero `__proto__` value from a callback patch returning a computed own data field, then replace the voice with `from: 'current'` keys for that channel. Even with an own-field-safe keys reader, base capture assigns the sampled number to the inherited setter. At phase zero the track sees `Object.prototype` as its base instead of the previously probed number. The slope map has the same unsafe assignment.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/trail.ts
- size: function
- cause: retarget maps use inherited property semantics
- confidence: sure

## Blank pose creation calls a custom channel copier with the wrong receiver
- where: src/engine/fold/blank.ts:31 (blanks)
- scenario: A typed custom class-valued channel implements `copy(v) { return this.lerp(v, v, 0); }`, with `lerp` constructing a fresh instance. The ordinary fold calls `channel.copy(rest)` successfully, but `mix.pose()` or `mix.probe(subject)` invokes the same method on the internal array of copiers, where `this.lerp` is undefined.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: copier stored without its channel receiver
- confidence: sure

## Fixed stepping replays time already covered in reduced-motion mode
- where: src/engine/fold/contribution.ts:392 (tick)
- scenario: Use a dynamic `reduce` callback, as in test/engine/time/wait.test.ts, and an off-lane patch with `stepMs: 10`. Probe at mix time 10 with reduction off, at 30 with reduction on, and at 40 with reduction off. The reduced callback at 30 advances `held.stepped` and can snap the state, but leaves the tick count at 1. The next probe steps again at timestamps 20 and 30 before stepping at 40, running those callbacks and sending any new events after the snap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: variable stepping advances the timestamp without advancing the fixed-grid cursor
- confidence: sure

## The fixed-step elapsed time differs from the public Setting contract
- where: src/engine/fold/contribution.ts:414 (tick)
- scenario: On a voice started at 0 with `stepMs: 10`, probe at 30 after the initial sample. Each callback gets a different `setting.elapsed` of 10, 20, or 30. The declared `Setting.elapsed` contract says all three intervals receive the sample's elapsed time of 30 and use `timestamp` for their individual ends. A patch branching on the documented elapsed time follows different branches.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: line
- cause: public elapsed documentation and fixed-step calculation disagree
- confidence: sure

## A nested probe of the same voice overwrites the outer callback's setting
- where: src/engine/fold/weigh.ts:33 (prime)
- scenario: Adapt the nested-probe case in test/probes.test.ts to one off-lane patch reaching both subjects, with only the outer subject's callback calling `m.probe('inner')`. Give the two subjects different staggers so their elapsed times differ. After the nested probe, reading the still-active outer callback's `setting.elapsed` returns the inner subject's elapsed time. Calling `setting.keep` there also targets the inner record because `voice.keepOn` has been overwritten.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: design
- cause: reentrant sampling overwrites shared per-voice callback context
- confidence: sure

## A rest check after a pull can zero a signal that sees a positive frame gap
- where: src/engine/fold/contribution.ts:691 (read)
- scenario: With lanes disabled, cue a constant nonrest patch with a signal returning 1 when `setting.dt > 0` and 0 otherwise. After the first frame, sync forward and call `pull` for the subject. The pull writes the nonrest value but does not stamp the probe's rest cache. An immediate `atRest(subject)` reuses the cached patch delta, weighs it with `dt = 0` and answers true. A normal probe uses the positive gap and answers with the nonrest pose. Reusing the sampled contribution should preserve the signal's gap without stepping the patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dry fold recomputes weight with a synthetic zero gap
- confidence: sure

## Fixed-step send history grows throughout a pause with handle scrubbing
- where: src/engine/fold/contribution.ts:462 (logSend)
- scenario: Keep one fixed-step stateful subject alive on a mix with finite history. Pause the mix clock, keep syncing host time, and repeatedly use the voice handle's normal rebuilding `seek` and probe the subject, as a voice scrubber does. Each rebuild logs a count-zero marker at the same mix time. The transport discards older paused frames as host time advances, but the send log only prunes by mix time and retains every marker for the life of the pause. It should retain a seed marker and the entries history can still reach.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: send log ignores expiration by frame inside a paused run
- confidence: sure

## A delayed track under a nonlinear remap leaves at the wrong speed
- where: src/engine/fold/contribution.ts:594 (slopeFor)
- scenario: Extend the delayed retarget in test/blending.test.ts with a full-window 1000 ms remap using `curve: u => (u + u * u) / 2` and set the track delay to 500 source ms. The retarget measures the old speed correctly, then divides it by the remap's source speed at cue time, 0.5. When the track finally leaves at source time 500, the remap's source speed is about 1.118, so a channel moving at 1 unit per mix ms leaves at about 2.236. The documented delay behavior is to hold and then leave at the measured speed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: all tracks use the remap derivative at the first probe
- confidence: sure

## Files read
src/engine/fold/blank.ts
src/engine/fold/contribution.ts
src/engine/fold/weigh.ts

<!-- done: 10 findings, files read: 3 -->
