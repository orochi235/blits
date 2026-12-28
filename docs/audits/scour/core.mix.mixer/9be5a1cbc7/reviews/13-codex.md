## A patch callback can drain events before a step succeeds
- where: src/engine/mix/mixer.ts:1140 (Mixer.drain)
- scenario: A patch's step sends an event, calls its captured mix's drain, then throws. The callback receives the event and clears it from the queue before runStep can roll it back. Even a patch that sends nothing can consume events queued for the host. The callback rules require this mutating call to throw before it reads or changes the queue.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing read guard on an event-queue mutation
- confidence: sure

## Projecting a dropped mix at its stop time can omit a voice it was already playing
- where: src/engine/mix/mixer.ts:982 (Mixer.project)
- scenario: Sync a transport with history, probe a member, cue a keys voice whose initial delta is nonzero, and drop that member without another sync. Its stopped pose includes the cue, but `m.project(m.now)` asks for the numbered frame, whose strict cut excludes cues made after its first probe. The projection of the stopped pose should include the voice.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: treating the stop position as a historical frame read
- confidence: sure

## A mix can tell its ticker to sleep while running backward toward earlier voices
- where: src/engine/mix/mixer.ts:1073 (Mixer.inert)
- scenario: With history and a tape, play a finite voice until it is done, advance farther, then set the mix rate to -1. Once a reverse sync clears the change while still after the voice's end, the mix has no active voice and reports inert. A ticker watching the mix stops syncing before the clock reaches the voice that should reappear. The transport's own inert check accounts for a moving drive.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing moving-drive check
- confidence: likely

## A blend member's stagger failure loses the documented member index
- where: src/engine/mix/mixer.ts:910 (Mixer.blend)
- scenario: Cue a blend with explicit subjects and a stagger callback that throws on a subject, as a host callback can when its lookup fails. The error occurs during cueBlend's per-member preparation, outside Mixer.blend's error wrapper, so the caller receives the raw error without the promised zero-based member or cause.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: function
- cause: only initial member validation is inside the diagnostic wrapper
- confidence: sure

## Files read

src/engine/mix/mixer.ts

<!-- done: 4 findings, files read: 1 -->
