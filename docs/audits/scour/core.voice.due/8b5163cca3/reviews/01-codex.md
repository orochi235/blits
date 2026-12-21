## A refused cue can change the interpolation of an already cued motion
- where: src/engine/voice/cue.ts:102 (cue)
- scenario: Cue a linear tween of x from 350 to 10 on a numeric mix without probing a subject. Try to cue the same patch on an angle mix whose reduce callback throws. Channel validation accepts the patch before any runs exist, and the second cue applies angle turns before it calls reduce. The numeric mix's first run now takes the short arc instead of reading 180 halfway through, even though the angle cue threw and only one voice owns the patch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shared motion configuration applied before fallible cue preparation
- confidence: sure

## A paused voice placed past its completion edge never completes on the live queue
- where: src/engine/voice/due.ts:262 (dueOf)
- scenario: After the first sync, cue an ordinary 100 ms keys patch with rate: 0 and seek: 150. Its live clock is already beyond the last pass. A full visit resolves played and begins the fade because elapsed is at least 100, but dueOf relies on endsAt(), which returns Infinity when the paused clock is anywhere other than exactly at the edge. The live queue never visits it, leaving the voice and its played promise pending indefinitely instead of completing at the next sync.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: scheduling tests whether a stopped clock can reach the edge instead of whether it has already passed it
- confidence: sure

## A replacement can remove its predecessor before the replacement is allowed to start
- where: src/engine/voice/cue.ts:66 (cue)
- scenario: A frame loop reads inert as true with a settled spring still holding a named subject. While the mix sleeps, cue a fresh spring replacing that spring's tag, naming the same subject and omitting start. cueStart makes the new voice pending until the wake sync, but the no-start top-level shortcut passes the immediate-start check anyway. enter immediately applies the replacement and retires the old exclusive voice with a zero fade. A probe before the wake sync loses the old contribution while the replacement is still waiting. The replacement contract requires a cue that can start immediately.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: implicit top-level start bypasses the check even when deferred to wake
- confidence: sure

## An out-only anchor bypasses the documented replacement restriction
- where: src/engine/voice/cue.ts:66 (cue)
- scenario: Cue a fresh spring with subjects, replaces, and anchor: { out: 500 } on an already synced mix. The cue is accepted and removes matching predecessors because anchored only tests start and in. VoiceSpec.replaces documents that a replacement with an anchor is refused.
- evidence: read
- severity: low
- fix:
- size: line
- cause: replacement validation checks only start anchors
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 4 findings, files read: 3 -->
