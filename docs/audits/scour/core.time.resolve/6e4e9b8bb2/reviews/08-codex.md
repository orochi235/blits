## Cycle checking rejects a cue that can follow an already dated out edge
- where: src/engine/time/check.ts:104 (sideWaits)
- scenario: Cue A with `anchor: { start: { with: 'B' }, out: 100 }` on an unpaced mix, then cue B with `anchor: { start: { of: 'A', mark: 'out' } }`. The checker rejects B because it treats A's out as waiting for A's start. A numeric out is already available while A is unplaced, so B can start at 100 and place A there too.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: unconditional out-to-start dependency
- confidence: sure

## A past announcement hides a cycle from the placement checker
- where: src/engine/time/check.ts:161 (anchorWaits)
- scenario: Announce Lead at 50, sync to 100, then cue Lead to start with Reply. Cue Reply to start with `{ name: 'Lead', resolver: 'next' }`. The checker treats the announcement as a way out and accepts Reply. Runtime skips 50 because it has already passed, and both voices wait for each other.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: announcement eligibility ignores the next cutoff
- confidence: sure

## A positive offset makes a pending next anchor skip the beat it picked
- where: src/engine/time/resolve.ts:305 (nextFrom)
- scenario: At time 0 announce beats at 100 and 300. Cue a voice with `anchor: { start: { with: { name: 'beat', resolver: 'next' }, by: 50 } }`. It initially has a start of 150. Sync at 110 and it moves to 350, since the next lookup cuts off at 110 and excludes the beat at 100. It should keep the selected beat until its scheduled start at 150.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: next cutoff uses the shifted start instead of the selected mark
- confidence: sure

## An owned voice can fade out before its anchor on a paused owner
- where: src/engine/time/place.ts:197 (outNext)
- scenario: Keep a child looping under an owner paused at mix time 50 and anchor the child's out to an explicit-score announcement at 200, with zero fade. The owner reads the same local time at 50 and 200. Placement inverts that local time to 50, so the child can leave on the next sync instead of at 200.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/marks/timing.ts
- size: function
- cause: out placement drops the anchor's absolute time on a stationary clock
- confidence: sure

## A join forgets the absolute time of a vanished member on a paused owner
- where: src/engine/time/resolve.ts:157 (member)
- scenario: Pause an owner at 50 and place a child at an `all` join of two explicit-score start anchors at 200 and 250, supplied by two other mixes on the transport. Drop the mix supplying 250 before either mark. The child moves to 200 because the vanished member's saved local time ties the other member and its 250 floor is lost. The join should keep the time that member last gave.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: join history stores local times without absolute floors
- confidence: sure

## An explicit score stops a sibling's pre-opening start from anchoring
- where: src/engine/time/resolve.ts:124 (answer)
- scenario: Cue an owner at 1000 with `seek: 500` and its child Lead at local time 0 on score S. A sibling that starts with Lead resolves to mix time 500 using the bare name. Change the query to `{ with: { score: 'S', name: 'Lead' } }` with Lead still the only match. The sibling remains pending because the pre-opening conversion is rejected solely for naming a score.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: query scope used as a proxy for sibling ownership
- confidence: sure

## Cross-mix anchor chains settle one mix per sync in reverse join order
- where: src/engine/time/place.ts:222 (settle)
- scenario: Join mixes A, B, C in that order. Cue C's voice to start with a future announcement, B's voice to start with C's, and A's voice to start with B's, using explicit score queries. Announce the mark at 100 and sync to 110. A reads unplaced B, then B reads unplaced C, and only C places. All three should start from 100 on the same sync, as they do when the chain is in one mix.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/mix/move.ts, src/engine/history/tape/placed.ts
- size: design
- cause: placement rounds stop at the mix boundary
- confidence: sure

## The placement type accepts two anchors for the same edge
- where: src/engine/time/anchor.ts:103 (readSpec)
- scenario: `anchor: { start: 100, in: 200 }` or `anchor: { out: 300, end: 400 }` typechecks in a cue. The cue throws because each pair describes the same edge. The declared placement shape should reject either pair.
- evidence: read
- severity: low
- fix: src/types/place.ts
- size: design
- cause: mutually exclusive placement fields typed independently
- confidence: sure

## A plain voice spec accepts both subject selectors
- where: src/engine/time/anchor.ts:98 (readSpec)
- scenario: Cue a patch typed for all subjects with both `subjects: selected` and `target: matches`. The ordinary VoiceSpec overload accepts the call, then cue throws. The public type should enforce the same selector choice as the narrowed overloads.
- evidence: read
- severity: low
- fix: src/types/voice.ts
- size: design
- cause: mutually exclusive subject selectors typed independently
- confidence: sure

## A voice spec accepts a timestamp and an anchor for its start
- where: src/engine/time/anchor.ts:107 (readSpec)
- scenario: Cue with `start: 100, anchor: { start: { with: 'lead' } }`. The spec type accepts both ways of placing the start and the call throws. A timestamp should typecheck with an out-only anchor, while an anchored start should exclude the timestamp.
- evidence: read
- severity: low
- fix: src/types/voice.ts, src/types/place.ts
- size: design
- cause: timestamp and anchored start typed independently
- confidence: sure

## Files read

src/engine/time/anchor.ts
src/engine/time/check.ts
src/engine/time/now.ts
src/engine/time/place.ts
src/engine/time/resolve.ts

<!-- done: 10 findings, files read: 5 -->
