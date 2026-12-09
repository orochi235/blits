## Rising a voice that was never fading disables history-free readback
- where: src/engine/voice/handle.ts:291 (VoiceHandle.rise)
- scenario: Cue a stateless phase patch on a mix without history, sync to 100, and call `h.rise()` while the voice is live and has no fade scheduled. The fade host leaves it alone, but the handle marks it written. A subsequent `m.project(50)` throws from the history-free readback check in `src/engine/history/tape/standing.ts`. The documented no-op should leave that projection available.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/voice/fade.ts
- size: function
- cause: unconditional write bookkeeping after a no-op rise
- confidence: sure

## Child handle reads and rate writes use the clock the owner just rewound over
- where: src/engine/voice/handle.ts:180 (VoiceHandle.elapsed), src/engine/voice/handle.ts:187 (VoiceHandle.rate), src/engine/voice/handle.ts:212 (VoiceHandle.ramp)
- scenario: Cue a looping child under an owner with history, sync to 100, set the child's rate to 2, sync to 200, and call `owner.seek(50)`. Before another sync, the child reports rate 2 and elapsed 0 by extending the rate-2 clock backward from its anchor at 100. The restored clock should report rate 1 and elapsed 50. Assigning `child.rate = 2` right after the seek also compares against that stale rate and takes the unchanged-rate branch. The next sync restores rate 1 and loses the new assignment.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/span-clock.ts
- size: design
- cause: child handle access precedes owner-clock segment reconciliation
- confidence: sure

## Files read

src/engine/voice/handle.ts

<!-- done: 2 findings, files read: 1 -->
