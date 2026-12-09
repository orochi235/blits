## A CPU fallback can meet a subject whose GPU candidate already has a different answer
- where: src/gpu/answers.ts:96 (Answers.of)
- scenario: While a new staggered shader's kernel compiles, eligibility builds a candidate from a subject's current delay. The application updates the subject's layout and probes on the CPU before the first GPU fold. The CPU meets it with the new delay because no hook was installed. When the kernel is ready, the GPU reuses and installs the old candidate, so the two engines sample the same voice at different phases.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: speculative answers outlive intervening CPU meetings
- confidence: sure

## Seeking back loses GPU meetings that already existed at the destination
- where: src/gpu/met.ts:64 (Met constructor seek listener)
- scenario: Fold a GPU-only spring at two distinct recorded frames, then seek back to the first. The later mark overwrote the earlier one and the listener deletes it. Before another GPU fold, a per-subject motion edit fails to find the earlier meeting through unheld and takes the timing path for an unmet subject.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only the latest fold is retained
- confidence: sure

## Repeating a registered subject can give its GPU rows different answers
- where: src/gpu/answers.ts:173 (Answers.answer)
- scenario: Register [cell, cell] to draw the same subject in two output rows and cue an unnamed staggered voice whose callback assigns the next delay on each first meeting. The first candidate asks for cell twice and puts different delays in the two rows. The CPU hook uses the first row's answer, and installation retains the last row's answer in known for a later registration. One subject should have one meeting and one delay in both rows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: answers are computed per row before any are cached by subject
- confidence: sure

## A spring cued at zero weight misses its GPU meeting
- where: src/gpu/eligible.ts:56 (idle)
- scenario: Cue a spring with weight 0, let the mix advance and fold the registered subject, retarget it without an explicit time, then advance the clock before raising its weight. A CPU probe at zero weight still creates the subject record, so the retarget is stamped when issued. GPU eligibility omits the motion voice and Met never marks it, so the retarget has no timestamp until a later sample and the spring starts moving late.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts, src/gpu/side.ts
- size: design
- cause: skipping a silent row also skips the subject meeting
- confidence: sure

## A seek back can reuse a newer GPU target rejection
- where: src/gpu/answers.ts:203 (Answers.unnamed)
- scenario: In a GPU-only mix with history, fold a subject accepted by a looping voice's target. Drop the subject, change its category so target rejects it, and fold it again. Seek to the first fold and fold there. There is no CPU subject record because the host only read GPU buffers, so the lookup uses the later cached null and leaves the subject out of the earlier pose.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: target answers have no history when the GPU alone meets subjects
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 5 findings, files read: 4 -->
