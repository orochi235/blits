## A blend rejected for a placement cycle leaves earlier members cued
- where: src/engine/mix/mixer.ts:606 (Mixer.blend)
- scenario: Blend two valid patches named A and B with a shared start anchor `{ with: 'B' }` and no existing B. A can wait for a future B, so it is cued. B is rejected for waiting on itself, but A remains pending even though the blend call threw.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: patch preflight omits member placement validation
- confidence: sure

## Cueing an owner from a span's wake listener turns that owner into a span
- where: src/engine/mix/mixer.ts:643 (Mixer.span)
- scenario: Sync a quiet mix, register an onWake listener that calls owns, then cue a span. The span's cue releases the wake notification while Mixer.fitting still holds that span's fit. The listener's ordinary owner inherits the same Fitting object, so it applies span restrictions to its children and can overwrite the original span's layout report.
- evidence: read
- severity: medium
- size: function
- cause: span construction state survives into the wake callback
- confidence: sure

## Mute wakes observers before the mix has finished muting
- where: src/engine/mix/mixer.ts:807 (Mixer.mute)
- scenario: With two playing voices on a synced mix, an onWake listener reads voices or probes immediately when mute({ over: 0 }) runs. The first voice's control change wakes it before that voice retires and before the second is muted. The rest of mute sends no further wake because the mix is already stirred.
- evidence: read
- severity: medium
- size: function
- cause: wake callbacks run inside the per-voice fade loop
- confidence: sure

## A mix and its transport disagree about the time at the last sync after a rebase
- where: src/engine/mix/mixer.ts:708 (Mixer.time)
- scenario: Sync a transport and its mix at host timestamp 0.1, rebase, then sync at 1000. The transport preserves its clock at 0.1 and returns it from time(1000). The mix subtracts the rounded offset, returning approximately 0.10000000000002274 instead.
- evidence: read
- severity: low
- size: line
- cause: duplicate timestamp conversion bypasses the transport's exact last-sync handling
- confidence: sure

## A user role can accidentally absorb a blend
- where: src/engine/mix/mixer.ts:588 (Mixer.blend)
- scenario: Cue a steady sum-channel contribution in role `blend:2` as the first voice on a fresh mix, then add a blend on the same channel. Both the independent voice and the blend members now have role `blend:2`. The fold treats all of them as alternatives, changing the pose where it should combine the independent contribution with the selected blend contribution.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/roles.ts, src/engine/fold/roles/role.ts
- size: design
- cause: generated blend roles share the namespace of caller-supplied roles
- confidence: sure

## Touch cannot invalidate only the undefined subject
- where: src/engine/mix/touch.ts:12 (touch), src/engine/mix/mixer.ts:814 (Mixer.touch)
- scenario: Use a mix keyed by string or undefined and probe both undefined and a string key. Update the table for both keys and call touch(undefined) to refresh the undefined subject. Both cached deltas are invalidated, so the string subject also sees its update before the next sync.
- evidence: read
- severity: low
- size: function
- cause: the all-subject overload uses a valid subject value as its sentinel
- confidence: sure

## Collected inert mixes leave weak references in the input waiting set
- where: src/engine/mix/mixer.ts:777 (Mixer.inert)
- scenario: Repeatedly create a mix with a frozen voice weighted by a steady level, read inert, close it and let it be collected. With no signal change afterward, the global waiting set keeps one WeakRef object per mix indefinitely, even though the mixes themselves can be collected.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/signals.ts
- size: function
- cause: sleeper registration has no collection cleanup
- confidence: sure

## Input changes can invoke wake listeners during sync
- where: src/engine/mix/mixer.ts:266 (Mixer.nudge)
- scenario: Register a wake listener and let a mix with a steady weight sleep by reading inert. In its next sync, have the host's reduce callback report an input change. The sleeper is still registered when reduce runs, so nudge calls wake inside sync despite the onWake guarantee.
- evidence: read
- severity: medium
- size: function
- cause: input wake bypasses the sync guard used by stir
- confidence: sure

## Touch misses cached deltas when a voice has just stopped sharing records
- where: src/engine/mix/touch.ts:20 (touch)
- scenario: Probe subject A on a stateless general voice that shares records but folds off lanes, for example one writing a custom channel with a rest value. Fade a different subject B out of the voice. That unshares it and makes A's chain stale. Change the table for A and call touch(A) before relinking. The old chain has no record for the voice and the voice is no longer in sharers, so A's next probe inherits the old shared stamp and returns the old delta.
- evidence: read
- severity: medium
- size: function
- cause: subject invalidation uses the previous chain and only current sharers
- confidence: sure

## Files read

src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 9 findings, files read: 2 -->
