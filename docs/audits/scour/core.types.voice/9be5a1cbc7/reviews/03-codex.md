## The store loading contract can omit the exact paused frame requested
- where: src/types/history.ts:54 (HistoryStore.load)
- scenario: Pause at mix time 100, generate several frames there, and resume long enough to page those frames out. A store implementing the documented latest-at-or-before plus strictly-later rule returns only the last frame at 100 for the frame stream. After prepare(100), seeking to an earlier numbered frame at 100 fails because coverFrame searches the loaded records by exact seq.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: time-only predecessor rule discards ties needed by numbered reads
- confidence: sure

## A history reviver cannot return a spec with a typed host weight signal
- where: src/types/history.ts:27 (HistoryOptions.revive)
- scenario: A mix uses a spec typed as VoiceSpec<string, Pose, { gain: number }> with weight reading setting.host.gain. Returning that spec from revive is rejected under strictFunctionTypes because the return type defaults the third parameter to unknown and therefore requires the signal to accept any host. The mix can cue the same spec directly.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: function
- cause: reviver erases the host type to unknown in a contravariant callback
- confidence: sure

## Backward remapped voices default to the remap's end time
- where: src/types/voice.ts:132 (VoiceSpec.seek)
- scenario: Cue a 1,000 ms patch backward with a 100 ms remap window and no explicit seek. The documented patch-duration formula says the handle starts at 1,000 ms, but Voice sets duration from the remap and starts at 100 ms. Using the documented value as an explicit seek therefore does not reproduce the default.
- evidence: read
- severity: low
- fix:
- size: line
- cause: backward seek default describes the source duration instead of the played pass
- confidence: sure

## Owner hits and child starts use different clocks under a remap
- where: src/types/voice.ts:394 (OwnerSpec.hits)
- scenario: Give an owner a linear remap from [0, 1000] over 500 ms and cue a child at start 200. An owner hit at 200 is booked at owner time 200, but the child starts at owner time 100. The documentation says both are on the same clock, so a host using matching numbers to align a hit with a child starts it late.
- evidence: read
- severity: low
- fix:
- size: line
- cause: owner hits documentation conflates the owner clock and remapped child clock
- confidence: sure

## Owner weightOf can read a signal for a subject that has never been probed
- where: src/types/voice.ts:585 (Handle.weightOf)
- scenario: Sync a mix with an active owner whose weight signal returns 0.5, then call the owner's weightOf for a new subject. The owner branch calls ownerBase, creates a subject record and runs the signal, returning 0.5. The public contract promises 0 before the subject's first probe.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/weigh.ts
- size: function
- cause: owner weight reads evaluate the current envelope and signal instead of reading probe state
- confidence: sure

## A typed whole-voice fade can silently turn into a unit-subject fade
- where: src/types/voice.ts:483 (VoiceFade.subject)
- scenario: In a default strict TypeScript project without exactOptionalPropertyTypes, { at: 500, over: 200, subject: undefined } satisfies VoiceFade. The runtime dispatches on property presence, ignores at and starts a subject fade immediately. For the unit subject this removes only its contribution while the voice stays cued, and for an owner it throws.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: optional-never accepts explicit undefined while runtime dispatches on key presence
- confidence: sure

## The documented axis weights omit grouped vector constraints
- where: src/types/voice.ts:200 (VoiceSpec.axes)
- scenario: Give a vec channel with a quaternion member four different weights in 0..1 to mask individual components. The documented per-axis contract allows it, but axisWeights throws because all components of one quaternion member must share one weight. A rest-less vec also throws even with equal weights.
- evidence: read
- severity: low
- fix:
- size: line
- cause: axis weight docs omit grouped-member and rest requirements
- confidence: sure

## Exact catch-up can produce different state depending on when probes start
- where: src/types/voice.ts:152 (VoiceSpec.catchUp)
- scenario: Use stepMs 10, maxDt 20 and a stateful patch that increments a counter each step. Probe one subject every 10 ms from the start and first probe another at 100 ms. The first takes ten steps, while tick caps the late subject's catch-up at two. The contract promises the same state however late the first probe and describes the cap only for single-step catch-up.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the catch-up contract omits maxDt's cap on fixed steps
- confidence: sure

## An explicit read can call a stateful patch before the subject has state
- where: src/types/voice.ts:611 (Handle.read)
- scenario: Cue a function patch with state returning { x: 1 }, at reading setting.state.x, and a velocity callback. Before ever probing a subject, call handle.read(subject, 50) while the voice is live. The supplied time bypasses frameOf's unmet-subject check, so fnRead passes undefined state to at and throws where the public contract calls for undefined.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: explicit read time bypasses the subject lifecycle guard
- confidence: sure

## Owners expose fade modes that always throw
- where: src/types/voice.ts:570 (Handle.fade)
- scenario: Call fade({ at: 'rest' }) on a handle from owns, or call fade({ subject }) on a span handle. Both calls type-check and are covered by the shared fade documentation, but fadeVoice rejects both before touching the owner.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/types/arc.ts
- size: design
- cause: the shared handle signature exposes leaf-only fade modes on owners
- confidence: sure

## A subject can still be faded out while the whole voice is fading
- where: src/types/voice.ts:566 (Handle.fade)
- scenario: Start a 200 ms whole-voice fade on a voice reaching two subjects, then call fade({ subject: a, over: 0 }) before the ramp ends. The second call immediately removes a's contribution and leaves b on the ramp, although the documentation says a call on an already fading voice leaves it as it is.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the whole-voice fade guard is documented as applying to subject fades
- confidence: sure

## A scheduled fade before a pending voice's start waits until the voice starts
- where: src/types/voice.ts:480 (VoiceFade.at)
- scenario: At mix time 0, cue a freeze-before voice for time 200 and call fade({ at: 50, over: 100 }). The already visible first frame still shows at full weight at time 100 because visitOne only starts a scheduled fade for live or frozen voices. At 200 the fade starts from 200, despite the documented fade start at 50.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: scheduled fade processing excludes pending voices and clamps to the start
- confidence: sure

## A same-frame replacement can take velocity from a motion that has never been probed
- where: src/types/voice.ts:243 (VoiceSpec.replaces)
- scenario: Immediately after sync, cue a moving spring with a tag and cue its replacement for the same named subject before probing. The replacement inherits the spring's starting velocity because unframed initializes and reads the run at time 0. The contract says a voice that has not met the subject adds nothing, so it predicts only the replacement's own velocity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the replacement documentation omits the unframed motion read
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 13 findings, files read: 2 -->
