## Dropping a subject leaves its GPU target answer visible to the next CPU probe
- where: src/gpu/answers.ts:76 (Answers.forget)
- scenario: Fold a registered object with an unnamed targeted voice, drop the object, change the predicate's answer and probe the object on the CPU before another GPU fold. The drop deletes the cached answer and arrays but the CPU still reads the old arrays through voice.asked, so it can miss the voice or keep applying it when the fresh predicate says otherwise. A stale CPU record can then feed the next GPU answer.
- evidence: read
- severity: medium
- size: function
- cause: invalidation leaves the installed answer hook active
- confidence: sure

## Closing the GPU side leaves its subject lookup and callbacks installed on live voices
- where: src/gpu/answers.ts:88 (Answers.of)
- scenario: Fold a targeted voice over registered objects, close the GPU side, then drop a subject and probe it again after changing its target membership. Closing removes the mix hooks but leaves voice.asked reading the closed side's arrays. With no forgot hook remaining, the CPU can use the stale answer indefinitely and the live voice also retains the full registration map.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: answer hooks have no teardown
- confidence: sure

## Replacing a registration makes an old fold count as a read of newly added subjects
- where: src/gpu/met.ts:38 (Met constructor unheld hook)
- scenario: Fold a general motion voice for A, register A and fresh subject B, and make an untimed change for B before folding or CPU-probing B. The old per-voice mark passes and the hook checks the new registration, returning a voice time for B although frameOf should return NaN until B is met.
- evidence: read
- severity: medium
- size: design
- cause: fold marks lack subject membership from the fold
- confidence: sure

## Two opposite angles in a role can fold to different directions on the CPU and GPU
- where: src/gpu/eligible.ts:180 (meanTurns)
- scenario: Cue two equal-weight members of one role writing -90 and +90 degrees, in that order, to a 360-degree angle channel. The CPU's meanTurn sees cancellation and averages the signed angles from zero, giving 0. The GPU takes the short arc from -90 toward +90, resolves the half-turn as -180, and gives -180 at the midpoint. Eligibility only falls back at three members.
- evidence: read
- severity: medium
- size: line
- cause: two-member eligibility assumes short-arc interpolation always matches the circular mean
- confidence: sure

## A CPU-only role member can move the role past an intervening GPU layer
- where: src/gpu/eligible.ts:150 (eligibility)
- scenario: Cue a CPU-only fn member of role R writing channel y, an ungrouped GPU keys voice writing an ordered blend channel x, then a GPU keys member of R writing x. All show for the same subject. The CPU puts R's x contribution before the ungrouped layer because the y member leads R. GPU eligibility excludes the y member but keeps x, so the shader finds R's first row after the ungrouped layer and reverses the two layers on x.
- evidence: read
- severity: medium
- size: design
- cause: channel eligibility ignores role ordering dependencies across channels
- confidence: sure

## A fade at rest can leave a GPU-only voice waiting indefinitely
- where: src/gpu/eligible.ts:97 (why)
- scenario: Play a GPU-compatible tween and call fade({ at: 'rest' }) without a deadline, then let the tween reach the channel's rest using only GPU reads. Eligibility still sends the voice to the GPU. Its shader and mirror never report a subject as rested to the mixer, and the retirement check waits for CPU probe records, so the voice stays fading even after every registered value has settled.
- evidence: read
- severity: medium
- size: line
- cause: eligibility permits a fade whose completion requires CPU observation
- confidence: sure

## A subject's positive weight can keep a motion change pending on the GPU
- where: src/gpu/unread.ts:38 (unreadOf)
- scenario: Give an otherwise visible motion voice a per-subject weight signal yielding 1e-50 for a subject with a due change. The CPU's double-precision weight is positive and its probe commits the change. The GPU's stored signal read rounds to zero, so unreadOf prevents the mirror from committing. A later increase in the signal can reveal the different stretch history.
- evidence: read
- severity: low
- fix: src/gpu/reads.ts, src/gpu/prepare.ts
- size: design
- cause: motion commit uses the quantized shader weight instead of CPU sampling precision
- confidence: sure

## A seek back can leave the GPU using target membership from after a drop
- where: src/gpu/answers.ts:157 (Answers.unnamed)
- scenario: With history enabled, CPU-probe a registered object reached by a target-only voice, then GPU-fold it. Drop the object, change target to false, and fold again. Seek to the original probe. The CPU can restore the reached record, but Answers.back only clears the packed arrays and unnamed returns the cached null from after the drop before looking at the restored record. The rebuilt GPU reach mask skips the object.
- evidence: read
- severity: medium
- size: function
- cause: cached target decisions take precedence over restored history records
- confidence: sure

## A backward seek retains GPU-only subject meetings and drops from the future
- where: src/gpu/met.ts:33 (Met constructor unheld hook)
- scenario: Cue a history-enabled motion voice, advance without folding, and later GPU-fold a registered subject without ever probing it on the CPU. Seek to a frame after cue but before that fold. The cue sequence still matches, so a motion read or untimed change can use the future fold as proof that the subject was already met. Conversely, a drop after a valid fold still suppresses that fold after seeking back before the drop.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: fold and drop tracking has no mix history position
- confidence: sure

## Inspecting GPU channels can lock in target answers for a voice that stays on the CPU
- where: src/gpu/eligible.ts:100 (why)
- scenario: Cue a CPU-only fn and an otherwise GPU-compatible targeted voice that both write x. Ask for a GPU channel before probing a registered subject, then change the subject so its target would now return true. Eligibility calls answers.of while inspecting the second voice even though x stays on the CPU. The first CPU probe takes the old false answer instead of deciding reach when it first sees the subject.
- evidence: read
- severity: medium
- size: design
- cause: candidate inspection installs answers before channel eligibility is known
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 10 findings, files read: 4 -->
