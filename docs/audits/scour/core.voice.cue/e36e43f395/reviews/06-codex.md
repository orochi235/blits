## A binding cannot cut its voices again after a seek undoes its drop
- where: src/engine/voice/bind.ts:51 (bind)
- scenario: In a mix with history and a tape, cue a long-running voice through a binding, advance, and drop the binding. Seek back to a frame where the voice was already playing but the drop had yet to happen, then call drop on the same binding. The voice is live again, but the permanent dropped flag skips the cut and the subject drop, leaving the revived voice playing.
- evidence: read
- severity: medium
- size: function
- cause: irreversible host flag guards replayable cleanup
- confidence: sure

## A bound child kept under an owner can play again after binding drop
- where: src/engine/voice/bind.ts:63 (cut)
- scenario: In a mix with history, cue a short bound child and a long sibling under the same forward-running owner. Advance until the short child has finished its fade and is kept quiet under the owner. Drop the binding, then seek the owner handle into the short child's pass. Both calls in cut leave the quiet child in place, and seeking the owner makes it contribute again on the dropped subject.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/mix/hosts.ts
- size: function
- cause: teardown uses a fade that skips quiet children
- confidence: sure

## A failed span fit leaves a cued child with no handle
- where: src/engine/voice/cue.ts:122 (cue)
- scenario: Give a span a custom fit function that throws for a two-child layout. Cue one child successfully, then cue a second. Enter adopts and inserts the second child before calling refit. The throw skips handle creation and tape recording, so mix.voices() can contain null despite its Handle[] signature, and the failed child remains in subsequent fits.
- evidence: read
- severity: medium
- size: function
- cause: fallible fit runs after registration and before handle creation
- confidence: sure

## A replacement can cut its predecessor while its own start waits for wake
- where: src/engine/voice/cue.ts:83 (cue)
- scenario: Let a tagged spring land, then read mix.inert as true and cue a fresh spring with replaces set to the tag, named subjects, and no explicit start. The replacement check accepts the cue, and enter cuts the predecessor immediately, but the new voice stays pending until the next sync. A probe between the cue and sync can show the rest pose instead of the replacement's starting pose.
- evidence: read
- severity: medium
- size: function
- cause: replacement validation bypasses the resolved start for default timing
- confidence: sure

## A past reverse exit is requeued forever when a braking ramp reaches zero between frames
- where: src/engine/voice/due.ts:251 (dueOf)
- scenario: Start a finite voice at elapsed 100 ms with rate -1, call ramp(0, 400), and sync next after 400 ms. The clock crossed its start during the ramp, but the visit sees rate zero and tests the forward end. The voice remains live and played and done stay pending. The due queue keeps filing the same past reverse exit on every sync instead of having that exit consumed once.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: queue uses ramp direction while visit uses instantaneous rate
- confidence: sure

## A patch cannot declare fields read from a callable host
- where: src/engine/voice/cue.ts:256 (playable)
- scenario: Use Object.assign(load, { gain: 0.5 }) as the typed host and declare reads: ['gain'] on a patch that returns setting.host.gain. Cue throws that host.gain is missing even though the field exists and is readable.
- evidence: read
- severity: low
- size: line
- cause: field check excludes functions
- confidence: sure

## VoiceSpec permits combining a subject list and a target predicate
- where: src/engine/voice/cue.ts:140 (checkCue)
- scenario: A caller builds a cue for a known list of subjects and adds a target predicate to filter it. Both fields on the same VoiceSpec typecheck. Cue throws at runtime because the two fields select mutually exclusive modes.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: mutually exclusive selectors are independent optional fields
- confidence: sure

## Files read

src/engine/voice/bind.ts
src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/handle.ts

<!-- done: 7 findings, files read: 4 -->
