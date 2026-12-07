## A CPU probe after a drop can restore the GPU's discarded target answer
- where: src/gpu/answers.ts:73 (Answers.forget)
- scenario: Fold a target-only voice while its target rejects a registered subject, change the target's backing selection to include the subject, call Mix.drop(subject), then probe it on the CPU before the next GPU fold. The CPU's aimsAt still reads false from voice.asked and records the subject as unreached. The subsequent GPU rebuild can copy that CPU answer, so the new selection never takes effect. The first reader after the drop should ask the target afresh.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts
- size: function
- cause: invalidation leaves the installed CPU hook's old answer visible
- confidence: sure

## Re-registering subjects makes an old fold count as a meeting for new or dropped subjects
- where: src/gpu/met.ts:60 (Met.clear)
- scenario: Fold an all-subject spring for A, drop A, and register [A, B] before dispatching again. Met.clear removes A's drop and the hook tests both subjects against the current index while using the previous fold's voice mark. A and B both get an elapsed voice time for untimed changes before either has been met again. A should remain unheld until another fold or probe, and B has never been folded at all.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts, src/gpu/side.ts
- size: design
- cause: voice marks have no subject membership from the fold they describe
- confidence: sure

## A fully faded-out subject still has a motion clock from its old GPU fold
- where: src/gpu/met.ts:32 (Met constructor)
- scenario: Fold a spring for A entirely on the GPU, then call the voice handle's fade with { subject: A, over: 0 }. The part operation clears any CPU record and releases A's motion state. A subsequent untimed spring read falls back to Met's old mark, which still reports A reached and returns a voice time. A parted subject should have no current voice time.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts
- size: function
- cause: the fallback checks the original reach answer but ignores completed subject fades
- confidence: sure

## Fade-to-rest voices can remain active indefinitely on a GPU-only read path
- where: src/gpu/eligible.ts:73 (why)
- scenario: Cue a GPU-compatible spring on a sum channel, call fade({ at: 'rest' }) without a deadline, and let its contribution settle at zero while the host uses sync and GPU channel reads. The settling code only retires the voice once CPU contribution reads have populated seen and restedCount. GPU eligibility still accepts the voice and GPU folding never makes that retirement decision. A later retarget can make the supposedly departed voice visible again.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: line
- cause: eligibility allows a fade whose completion depends on CPU subject records
- confidence: sure

## A role with two opposite angles can fold 180 degrees away from the CPU result
- where: src/gpu/eligible.ts:180 (meanTurns)
- scenario: Cue constant values of 180 and then 0 on a 360-degree sum-angle channel, in one role at equal full weights. The eligibility check keeps the role on the GPU. Sequential shortest-path interpolation returns 90. CPU meanTurn detects cancellation and averages the angles wrapped from zero, yielding -90.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: line
- cause: the two-member shortcut ignores the cancellation rule
- confidence: sure

## A role can fold at the wrong position when its first member writes another channel
- where: src/gpu/eligible.ts:146 (eligibility)
- scenario: Cue a CPU-only voice writing y in role R, then an independent GPU-packable layer on a stacked color channel, then a GPU-packable layer on that color channel in role R. Give all three positive weights and let all reach the subject. CPU folding places R's color layer at the first voice, before the independent layer. GPU eligibility discards the y-only member and leaves the color channel eligible, so the GPU puts R after the independent layer and reverses their order in the stack.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: design
- cause: channel filtering drops role leaders with no eligible output
- confidence: sure

## GPU device loss leaves CPU target and stagger hooks attached
- where: src/gpu/answers.ts:88 (Answers.of)
- scenario: GPU evaluation caches a target answer, the device is lost, and the host continues with CPU probes. The GPU release path closes Met and removes the mix's forget hook, but the voice's Asked closure still reads the GPU table. Change whether the target accepts A and drop A. The next CPU probe reads the old selection from the detached GPU table indefinitely, instead of asking the target again. The old index also keeps its subject keys alive through the closure.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts, src/gpu/side.ts
- size: function
- cause: GPU teardown removes mixer hooks without detaching per-voice hooks
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 7 findings, files read: 4 -->
