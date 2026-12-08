## A rejected blend can leave earlier members cued
- where: src/engine/mix/mixer.ts:615 (Mixer.blend)
- scenario: Blend members named `first` and `second` with a shared `anchor: { start: { with: 'second' } }` on a fresh mix. The first member is accepted while its anchor waits for a missing voice. The second member throws because its anchor waits on itself, leaving the first member and its cue on the mix. A rejected blend should leave no members cued.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/time/place.ts
- size: design
- cause: partial preflight before sequential cue insertion
- confidence: sure

## An owner cued by a span's wake listener inherits the span's fit
- where: src/engine/mix/mixer.ts:643 (Mixer.span)
- scenario: After a sync, install an onWake listener that calls `mix.owns({ name: 'group' })`, then cue a span. The inner cue dispatches the listener before `span` clears its temporary `fitting` field, so the plain owner shares the span's Fitting. Cues under that owner then face span restrictions, such as rejection of a child with an explicit start, and fitting either group can change the other's fit.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: span construction state visible during wake dispatch
- confidence: sure

## A wake listener can change which voices mute fades
- where: src/engine/mix/mixer.ts:807 (Mixer.mute)
- scenario: Cue two voices, sync, and install an onWake listener that cues a replacement tone when the mix is muted. The first fade calls `noted`, which dispatches the listener synchronously. The live array iterator then reaches the newly appended tone and mutes it too. With a tape, that new cue is also recorded before the mute that triggered the listener.
- evidence: read
- severity: medium
- size: function
- cause: wake dispatch inside a bulk mutation before its tape entry
- confidence: sure

## Touching the undefined subject invalidates every subject
- where: src/engine/mix/touch.ts:12 (touch)
- scenario: A mix keyed by `string | undefined` probes both `undefined` and `'fallback'` against a mutable lookup table. After editing both entries, `mix.touch(undefined)` makes the next probe of `'fallback'` read its changed entry as well. The supplied subject should scope the refresh to its own cached delta.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: function
- cause: explicit undefined collapsed with omitted argument
- confidence: sure

## An explicit voice role can collide with a blend's private role
- where: src/engine/mix/mixer.ts:588 (Mixer.blend)
- scenario: On a fresh mix, cue a voice with the supported role string `blend:2`, then cue a blend. The first cue takes ID 1 and the blend uses `blend:2` for its members. The fold treats the unrelated voice as another alternative in the blend's role, so overlapping contributions interpolate instead of stacking independently.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/roles.ts
- size: design
- cause: generated role identity shares the user string namespace
- confidence: sure

## A mix can report the wrong time at its own last sync timestamp
- where: src/engine/mix/mixer.ts:708 (Mixer.time)
- scenario: Sync at 0.1 ms, call `rebase()`, then sync at 1000 ms. The clock still stands at 0.1 ms. `mix.time(1000)` subtracts the rounded offset 999.9 and returns about 0.10000000000002274. The transport returns its actual position at the last sync timestamp, which is also what the mix should report.
- evidence: read
- severity: low
- size: line
- cause: mix bypasses the transport's exact latest-timestamp lookup
- confidence: sure

## A dropped mix's clock forecast keeps running
- where: src/engine/mix/mixer.ts:708 (Mixer.time), src/engine/mix/mixer.ts:713 (Mixer.when)
- scenario: Sync a transport at 0 ms, drop one of its mixes, and sync the transport at 100 ms. The dropped mix's `now` still reads 0 ms as documented, but its `time(100)` reads 100 ms and `when(100)` returns a finite timestamp. The dropped mix's clock stays at 0 ms and cannot reach 100 ms while dropped.
- evidence: read
- severity: low
- size: function
- cause: conversions ignore the dropped clock state
- confidence: sure

## Sending after a nested probe attributes the event to the nested voice
- where: src/engine/mix/mixer.ts:388 (Mixer.send)
- scenario: With lanes disabled, cue one patch for subject A and another for subject B. In A's patch, call `mix.probe(B)` and then `setting.send('A read')`. The inner contribution replaces the mix-wide sending context and leaves it pointing to B. The drained event carries B and B's voice and tags, so filtering by A's tag misses it.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/fold/weigh.ts, src/engine/mix/hosts.ts
- size: design
- cause: shared event context overwritten by nested folds
- confidence: sure

## Touching one subject discards other subjects' blend readings
- where: src/engine/mix/touch.ts:11 (touch)
- scenario: With lanes disabled, probe A and B in a two-member blend whose signal reads a per-subject table. Change B's table entry, call `mix.touch(A)`, and probe B again without syncing. B's blend signal is called again and its pose shifts even though only A was touched. B should keep the shared reading it already took in the current frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts
- size: design
- cause: subject-local refresh advances the global blend cache epoch
- confidence: sure

## Files read

src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 9 findings, files read: 2 -->
