## Replaying a cue can ask its fit about stagger delays first observed after that cue
- where: src/engine/time/span-staggers.ts:27 (staggersOf)
- scenario: Use the cue, probe, cue sequence from test/span.test.ts with the first child lasting 300 ms and the probe discovering a 150 ms delay. Give the span a fit that accepts a single claim up to 400 ms, and accepts two claims. Live, the first cue offers one 300 ms claim and the second offers two claims, with the first now 450 ms. On replay the first cue alone offers 450 ms because the second cue's fit overwrote the single saved bounds for the first child's whole cue frame. The fit throws on replay of a cue that succeeded live.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one stagger snapshot per child per frame instead of per fit
- confidence: sure

## Restoring a skipped child loses a seek made on its pending handle
- where: src/engine/time/span-plan.ts:64 (initialElapsed)
- scenario: In the 500 ms span with a 480 ms lead child and a skipped 50 ms ballast child from test/span.test.ts, seek the still-pending ballast handle to 30 ms, turn its rate to -1 and cue the next child. The handle's seek sets anchorElapsed and pendingSeek, but the fit discards that elapsed because the child is still flagged skipped. The child plays backward from 50 ms and occupies 50 ms of the queue instead of playing from 30 ms and occupying 30 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: design
- cause: explicit seek and fit-authored end share the skipped child's clock anchor
- confidence: sure

## A cue rehearsal can miss a fit rejection caused by a stagger already observed live
- where: src/engine/time/span-staggers.ts:32 (cuedAgain)
- scenario: Cue a 300 ms child, then probe a subject whose stagger is 150 ms in the same frame. Cue a second child with an anchored earliest so the host fit is rehearsed. Have the fit throw when adding a second child if the first claim exceeds 400 ms. The standing copy is marked projecting, so the rehearsal reads the old fitStaggers fallback (300 ms) even though cueStaggers already contains the observed delay. The live fit sees 450 ms, rejects after enter has joined the second child, and leaves a cue behind.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: standing rehearsal copies mistaken for recued historical voices
- confidence: sure

## The budget cuts short an explicit fade on an empty span
- where: src/engine/time/spans.ts:321 (lapse)
- scenario: After syncing to 0, cue an empty 100 ms span and call its handle's fade with over: 200. Sync to 110. The span is still fading and has no playing children, so the budget sweep releases it with done time 100. The nested timing path already checks for no active fade before treating the budget as a release event.
- evidence: read
- severity: low
- fix:
- size: line
- cause: budget sweep accepts an active fade
- confidence: sure

## A span can lapse while its clock runs back toward a retained child
- where: src/engine/time/spans.ts:330 (lapses)
- scenario: With history retaining completed children, give a 400 ms span a 100 ms child and sync to 150 so the child is quiet and the span is still live. Turn the span backward and seek its handle to 500. On a sync before the span's clock drops below 400, plays is false and the budget sweep releases the span and child. The child should return when the backward clock reaches 100. The owner helper keeps already recognizes this sequence as a retained child ahead in the direction of playback.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: budget expiry checks current play without checking retained children the clock can reach
- confidence: likely

## Files read

src/engine/time/span-plan.ts
src/engine/time/span-staggers.ts
src/engine/time/spans.ts

<!-- done: 5 findings, files read: 3 -->
