## A motion cue rejected by reduce still reconfigures its patch
- where: src/engine/voice/cue.ts:102 (cue)
- scenario: Cue a fresh motion patch on an angle channel while the mix's dynamic reduce callback throws. Catch the error and use the same patch to create a run before retrying the cue. The patch already carries the rejected channel's turn settings and can aim that run along a different path. It should retain its pre-cue configuration when the cue fails.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: channel configuration applied before the reduce callback and span trials succeed
- confidence: sure

## A paused voice sought past its end never completes
- where: src/engine/voice/due.ts:262 (dueOf)
- scenario: Start an ordinary 100 ms one-shot, pause its handle partway through with rate = 0, then scrub forward with handle.seek(120). The voice remains live and its done promise stays pending on subsequent syncs. endsAt returns Infinity because the paused clock is away from the exact endpoint, so the queue never visits the voice. The full-walk path checks whether elapsed is at or beyond the endpoint and finishes it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduling tests whether the endpoint can be reached instead of whether it has already been passed
- confidence: sure

## A replacement can remove the old voice while its own start is still waiting for wake
- where: src/engine/voice/cue.ts:68 (cue)
- scenario: Let a tagged spring settle and the mix sleep, then cue a fresh spring with its subject, `replaces` set to the old tag and no explicit start. The replacement check accepts the cue even though its start is Infinity until wake. Entering the cue removes the old voice immediately while the replacement is pending. The documented replacement handoff requires both sides to occur at the same time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement validation treats an omitted root start as immediate even when dozing defers it
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 3 findings, files read: 3 -->
