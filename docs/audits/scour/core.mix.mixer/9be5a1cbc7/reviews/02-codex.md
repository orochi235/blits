## A rejected blend member can leave earlier members playing
- where: src/engine/mix/mixer.ts:605 (blend)
- scenario: Blend a patch writing a vector position with a patch writing only opacity and supply `axes` for position. Both patches pass preflight, then the second voice's constructor throws because it does not write position. The first voice remains cued and, with a tape, its cue is recorded. A rejected blend should leave neither member playing.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/voice.ts
- size: function
- cause: preflight skips member-specific constructor validation
- confidence: sure

## A blend can join a caller's existing role
- where: src/engine/mix/mixer.ts:588 (blend)
- scenario: On a fresh mix, cue voice 1 with role `blend:2`, then cue a two-member blend. The mixer assigns the blend that same role, so the existing voice competes with the alternatives instead of folding separately. The public role string can also collide when a voice is cued after the blend.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/roster.ts
- size: design
- cause: generated role identifiers share the public role namespace
- confidence: sure

## A span's wake listener can turn an ordinary owner into a span
- where: src/engine/mix/mixer.ts:643 (span)
- scenario: After a sync, register an onWake listener that calls `mix.owns({})`, then cue a span. The span's internal cue flushes wake listeners while `mix.fitting` still holds its Fitting. The ordinary owner takes that same Fitting, so its children are laid out under the span's settings and can overwrite the span's fit report. It should keep its own ordinary owner clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: temporary fitting state survives into wake callback
- confidence: sure

## Mute wakes the host before it has faded the full mix
- where: src/engine/mix/mixer.ts:804 (mute)
- scenario: After syncing a mix with two live voices, register an onWake listener that probes and then call `mute({ over: 0 })`. The first voice's fade calls `noted`, which wakes the listener before retiring that voice and before touching the second voice. The listener sees an intermediate pose and gets no second notification for the completed mute.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: multi-voice mute does not defer wake delivery
- confidence: sure

## A dropped mix still accepts new bookers that never run
- where: src/engine/mix/mixer.ts:661 (book)
- scenario: Drop a mix from its transport and call `mix.book` with ordinary booking options. The call installs a booker on the dropped mix, which the transport no longer visits. A dropped mix is documented to take no more calls and should reject the new booker.
- evidence: read
- severity: low
- fix:
- size: line
- cause: booking bypasses the attachment check
- confidence: sure

## A stagger callback can attach blend weights to an unrelated voice
- where: src/engine/mix/mixer.ts:618 (blend)
- scenario: Blend two patches over a named subject. In the shared stagger callback, cue an unrelated voice once. The blend member has already taken its ID but has yet to enter the ID-sorted list, so the unrelated voice comes last when the outer cue returns. Blend then assigns the first member's signal share to the unrelated voice, leaving the actual first member with the unsplit signal.
- evidence: read
- severity: low
- fix: src/engine/voice/handle.ts
- size: function
- cause: assumes the last cued voice belongs to the returned handle
- confidence: sure

## Mix time at the last sync can disagree with the transport clock after rebase
- where: src/engine/mix/mixer.ts:708 (time)
- scenario: Sync at 0.1 ms, rebase, then sync at 1000000 ms. The clock still stands at 0.1 ms. At that last timestamp, `Mix.time` subtracts the offset and reads about 0.0999999999767 ms, while `Transport.time` returns the exact standing time. The mix's conversion should agree with its clock at the last sync.
- evidence: read
- severity: low
- fix:
- size: line
- cause: mix bypasses the transport's exact last-timestamp mapping
- confidence: sure

## A nested probe can send an event under the wrong subject
- where: src/engine/mix/mixer.ts:665 (probe)
- scenario: On a mix with lanes off, a patch for subject A probes subject B to read a dependency, then calls A's `setting.send`. Reading B overwrites the mix's sending context. A's event is queued with B as its subject and with B's voice ID if a different voice answered. It should be attributed to A's patch call.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: probe does not restore the caller's sending context
- confidence: sure

## Touch leaves the old tape branch active after a seek back
- where: src/engine/mix/touch.ts:28 (touch)
- scenario: With history and a tape, record a later cue, seek back before it, change an external pose table, and call `touch(subject)`. The call stirs the mix but writes no tape entry. Seeking ahead still plays the old cue, although the repository's scrubbing rules say a host call other than a rate write cuts off the tape ahead.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: touch bypasses tape recording
- confidence: sure

## Touch can refresh a declared host field without preserving the new reading
- where: src/engine/mix/touch.ts:11 (touch)
- scenario: With `history.inputs`, probe a patch that declares `reads: ['x']` at one sync with host x = 1. Set x to 2, touch, and probe again before the next sync. The second pose reads 2, but the host snapshot still contains 1 because it is keyed by the unchanged transport sequence. A later projection to that frame can report the old pose as exact.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts
- size: design
- cause: cache invalidation has no corresponding host history boundary
- confidence: likely

## Touch cannot invalidate only the undefined subject
- where: src/engine/mix/touch.ts:12 (touch)
- scenario: Use a mix with subjects of type `string | undefined`. Probe both `undefined` and a string, change their external values, then explicitly call `touch(undefined)`. Both subjects reread their patch values, although a supplied subject should invalidate only that subject and an omitted argument should invalidate all.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: function
- cause: undefined doubles as the all-subjects sentinel
- confidence: sure

## Files read

src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 11 findings, files read: 2 -->
