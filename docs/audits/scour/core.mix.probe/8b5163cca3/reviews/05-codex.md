## A gain write closes the earlier projection window without history
- where: src/engine/mix/gain.ts:24 (setGain)
- scenario: Cue a long stateless keys voice on a sum channel, sync to 0 and 100, and project at 50 on a mix without history. That projection works until you set gain to 0.5 at 100. The next project(50) throws because stir advanced transport.settled to 100. The same voice and clock still describe time 50, and the projection should use the new gain.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: gain advances the historical cutoff
- confidence: sure

## Adding a booker closes the earlier projection window without history
- where: src/engine/mix/hosts.ts:97 (book)
- scenario: Cue a long stateless keys voice on a sum channel and sync to 0 and 100 on a mix without history. Project at 50, then attach a booker at 100 with a finite lookahead and a clock. The next project(50) throws because registering the booker advanced transport.settled. Booking changes delivery of marks and hits, so the same voice should still project at 50.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: booker registration advances the historical cutoff
- confidence: sure

## An empty or rejected pull marks the history frame as already read
- where: src/engine/mix/probe.ts:137 (pull)
- scenario: On a mix with history, sync a new frame, call pull([], { x: new Float64Array(0) }), then cue an immediately active keys voice and probe a subject for the first time in that frame. The live pose includes the voice, but projecting the numbered frame omits it because pull set looked before any subject was read. A pull rejected for short columns has the same effect after the caller catches the error.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: read phase advances before row validation and sampling
- confidence: sure

## A cached pose drops channels whose merge explicitly produced undefined
- where: src/engine/mix/held-poses.ts:65 (HeldPoses.hold)
- scenario: Use a custom Channel<string | undefined> without a rest to combine labels, with merge returning undefined when two labels disagree. On a gridded mix with lanes disabled, cue two patches that write different labels. A first probe writes an own label property whose value is undefined. The next probe on the held frame deletes that property, so Object.hasOwn and object spread give different answers for the same pose.
- evidence: read
- severity: low
- fix: src/engine/history/tape/project.ts
- size: function
- cause: absent fields share the marker for present undefined values
- confidence: sure

## Files read

src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/touch.ts

<!-- done: 4 findings, files read: 7 -->
