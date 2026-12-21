## A replayed cue shares its spatial bound with the live voice during projection
- where: src/engine/voice/cue.ts:346 (aheadOf)
- scenario: Cue a weighted patch with a within finder on a mix with a tape, seek back before its cue, and project forward across that cue. The replay copy inherits the parked voice's Bound by reference. Its finder uses the live mix's frame and places, so it can reuse the live frame's membership or resolve indices against the live places even when replay has changed the projected places. The projection should use membership and cache state from its own frame and places, as it does for voices already present when the projection is made.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: line
- cause: tape cue copy omits bound rebinding
- confidence: sure

## A paused voice sought past its finishing edge can remain live indefinitely
- where: src/engine/voice/due.ts:262 (dueOf)
- scenario: Sync a mix, cue a 100 ms patch at rate 0, then seek its handle to 150 ms and sync again. The handle reschedules the live voice, but endsAt returns Infinity because a steady zero-rate clock is held at 150 and never reads the exact endpoint at 100. The queue skips it indefinitely. The full frame visitor checks elapsed >= 100, settles played and starts the fade or freezes the voice as configured. The queued path should perform the same transition.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: exact endpoint reachability used for an already crossed edge
- confidence: sure

## A failed cue can leave a GPU timing buffer attached to an unreachable voice
- where: src/engine/voice/cue.ts:91 (cue)
- scenario: On a GPU mix with 40,000 registered subjects, cue a GPU-compatible keys patch naming the same subjects in order with two finite stagger levels. Let the mix's reduce callback throw on that cue, and retry as the app recovers. The GPU staging hook runs before the reduce callback and allocates a standalone level-code buffer. The cue never enters the mix, so its voice never reaches done and the GPU's pruning keeps its buffer until the GPU side is cleared. Each failed retry with a fresh ordered delay array can add another buffer.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/timings.ts
- size: function
- cause: GPU staging precedes cue acceptance
- confidence: sure

## A replacement cue can take out its predecessors while its own start waits for wake
- where: src/engine/voice/cue.ts:66 (cue)
- scenario: Sync a mix with a settled spring tagged active on a named subject, then read inert to put the mix to sleep. Cue a fresh spring on that subject with replaces: 'active' and no explicit start. cueStart puts its start at Infinity until the next sync, but checkReplaces receives true from the no-start root shortcut and enter runs the replacement immediately. The old spring leaves before its successor can play, even though replaces requires a voice that starts at its cue. Refusing the delayed replacement would preserve the existing spring.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: replacement validation bypasses the computed start
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 4 findings, files read: 3 -->
