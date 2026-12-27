## Replaying the first cue in a frame can give its fit a stagger learned after that cue
- where: src/engine/time/span-staggers.ts:25 (staggersOf)
- scenario: On a taped mix, cue a 300 ms child with no named subjects and a stagger of 150 ms for a particular subject. Use a custom fit that rejects a lone claim longer than 300 ms. The first cue passes live. Probe the delayed subject, then cue a second child in the same frame. That two-child fit passes and saves the 150 ms bound on the first child. Replay or project across the frame from before the cues. The fit for the first cue alone now receives a 450 ms claim and throws, although that cue succeeded live.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/census.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: one saved stagger bound serves every fit in a cue frame
- confidence: sure

## A nested span's trial can miss a throw caused by its parent placing it in the past
- where: src/engine/time/span-plan.ts:294 (trialOwn)
- scenario: Advance a queue span with no children to local time 200, then cue a nested span with duration 500 and numeric earliest 100. Its custom fit accepts left 500 and throws for left below 500. The detached trial sees the pending child's clock at 0 and passes. The parent places the child at 100, so the nested span now reads 100 and its real first fit sees left 400. The fit throws after the nested span has already joined the mix, violating whole-cue refusal.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/time/spans.ts
- size: design
- cause: first fit rehearsed before the parent places the span
- confidence: sure

## An earliest anchor can start a child before its mark while the span is paused
- where: src/engine/time/span-plan.ts:131 (lineUp)
- scenario: Sync at 0, open a span with rate 0, and announce a scored mark at mix time 500. Before advancing the mix, cue a child with earliest set to that mark. Both mix time 0 and 500 map to span time 0. The fit uses only that local time and starts the child immediately, although the anchor supplies a mix-time floor of 500 for this stationary clock. A queue behind the child can also be placed from the premature start.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/time/spans.ts
- size: design
- cause: earliest fitting discards the anchor's mix-time floor
- confidence: sure

## An expired span can retire at Infinity after a seek and a ramp from rest
- where: src/engine/time/spans.ts:322 (lapse)
- scenario: Sync at 0 and open an empty span with duration 500 and rate 0. Seek its handle to 600, ramp its rate to 1 over 200 ms, then sync at 16. The span is already past budget and has no children, so it lapses. Its current ramp never reads 500, so timeAt returns Infinity and retirement records that as its done time even though the span has already left. The expiry needs a finite timestamp at or before the sync.
- evidence: read
- severity: low
- size: function
- cause: next clock crossing used to date a budget already passed
- confidence: sure

## Refitting a skipped pending child discards a seek written on its handle
- where: src/engine/time/span-plan.ts:61 (initialElapsed)
- scenario: In a 500 ms overrun span, queue a required 480 ms child and a 50 ms ballast child. The fit skips the ballast and leaves it pending at 480. Before it starts, set its handle rate to -1 and seek it to 20. Cue a 10 ms successor to trigger a refit. The reversed ballast can no longer be skipped, but the fit restores it at 50 instead of the handle's 20 and places the successor at 530 instead of 500.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/engine/voice/handle.ts
- size: function
- cause: skipped start reconstructed from cue options after a handle seek
- confidence: sure

## A child sought out of its frozen end is omitted from the next fit
- where: src/engine/time/span-plan.ts:117 (lineUp)
- scenario: In a queue span with a 1000 ms budget, cue a 200 ms child with freeze set to after. Sync at 250 so it is frozen, seek its handle to 50, then cue a sibling before the next sync. The seek changes the clock immediately, but the frozen state is cleared by the next visit. The fit filters the child out and starts the sibling at 250. The first child has 150 ms left to play, so the queue should schedule the sibling at 400.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/mix/move.ts
- size: function
- cause: fit trusts the frozen state after the clock changes
- confidence: sure

## Files read

src/engine/time/span-plan.ts
src/engine/time/span-staggers.ts
src/engine/time/spans.ts

<!-- done: 6 findings, files read: 3 -->
