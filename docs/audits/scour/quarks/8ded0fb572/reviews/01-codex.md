## One subject's speed multiplier can change another system's unchanneled size
- where: packages/quarks/src/drive.ts:167 (emit), packages/quarks/src/drive.ts:288 (write)
- scenario: Use a kit with speed and without size. Share one ConstantValue between system A's startSpeed and system B's startSize, and give B its own startSpeed generator. With A's speed multiplier at 2, burst first on A and then on B in one write. B's particles are born at twice their authored size because A's generator stays scaled until the whole write ends. Size is supposed to stay authored when its channel is absent.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: generator restoration is deferred past the next subject's emission
- confidence: sure

## A burst on a subject attached to two drivers goes to whichever writes first
- where: packages/quarks/src/drive.ts:262 (write)
- scenario: Attach the same mix subject to two drivers that share a burst tag, placing their systems at different points. Queue a patch burst for the subject before either driver writes. The first driver takes the whole event locally and the second sees nothing. Reversing write order changes which point emits, even though neither the attachments nor the event changed. The shared-tag path needs consistent routing for a subject bound in both places.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: local delivery skips the other matching attachments
- confidence: sure

## An empty driver leaves its burst tag registered for the lifetime of the mix
- where: packages/quarks/src/drive.ts:104 (drainers), packages/quarks/src/drive.ts:219 (detach)
- scenario: Reuse one mix while creating and dropping effects with distinct generated burst tags. Each driver adds a tag and a Set immediately, and removing its last subject only removes its bound map from that Set. Even drivers that never attach a subject leave an entry. The live mix retains every historical tag and empty Set as effects come and go.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: empty tag entries are never removed
- confidence: sure

## A null burst payload aborts the frame and discards valid bursts in the same drain
- where: packages/quarks/src/drive.ts:258 (write)
- scenario: A patch sends null under the driver's burst tag and another patch sends a valid burst under it. The mix's send payload accepts arbitrary values. The driver drains both, then dereferencing count on null throws before the emission loop runs. The valid event is already removed from the mix and never reaches its attached subject. A payload without a valid count should contribute zero.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: burst payload validation dereferences the payload before checking its shape
- confidence: sure

## Dropping an emitter inside its position callback can still spawn particles and leave its generators scaled
- where: packages/quarks/src/drive.ts:143 (emit), packages/quarks/src/drive.ts:288 (write)
- scenario: An emitter's position callback detects that its owner is gone, calls emitter.drop(), and returns its last position. If it was the only attachment on the system, detach removes the system from the restoration map. The in-progress emit still uses the detached binding, scales its generators and spawns the queued particles. The final restoration misses the removed system, so the scales persist after drop.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: emit uses the captured binding after calling host code and restoration relies on the current attachment map
- confidence: sure

## A failed probe can emit a queued burst using an incomplete pose
- where: packages/quarks/src/drive.ts:247 (write), packages/quarks/src/drive.ts:274 (write)
- scenario: Queue a burst for a subject whose first voice supplies speed and whose later voice throws while the mix folds its size contribution. The driver catches the probe error, consumes the burst anyway, and emits using the partially folded output, with the size contribution missing. The burst should wait for a valid probe or be discarded with the failed subject's frame.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: probe failure does not exclude the subject from emission
- confidence: sure

## A behavior that throws after particles are born leaves the emitted map short
- where: packages/quarks/src/drive.ts:279 (write)
- scenario: Burst several particles and have a behavior throw on the second initialization. Quarks has already added the first particle and can also have added the particle whose initializer throws, as the existing drive test notes. The driver leaves the subject absent from emitted because it only records a count after emit returns normally. Callers inspecting emitted after catching the error see zero for a subject whose particles are alive.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: emission accounting only runs after a completely successful system.emit
- confidence: sure

## Exact carry receives already-rounded capped frame time
- where: packages/quarks/src/drive.ts:237 (write)
- scenario: Set maxDt to 0.1 ms and a constant rate of 1000 particles per second, then write after each of ten syncs spaced 1 ms apart. Each sync contributes the same cap. Exact arithmetic on ten copies of the binary64 cap reaches a particle on the tenth sync, while the mix's rounded cumulative played value is 0.9999999999999999 ms. Subtracting consecutive cumulative values before adding to Carry cannot recover the lost time, so birth is delayed.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts, src/engine/mix/mixer.ts, src/types/mix.ts
- size: design
- cause: exact product accumulation starts after time has already been rounded in the cumulative clock
- confidence: sure

## A sufficiently large finite rate makes exact carry loop forever
- where: packages/quarks/src/carry.ts:46 (Carry.take)
- scenario: Feed rate 2 ** 53 and a 1000 ms write interval. The product passes drive's finite guard, and the computed whole particle count is 2 ** 53. At that magnitude n + 1 rounds back to n, so the threshold check keeps succeeding while n++ cannot change n. The write should reject or bound an unrepresentable emission request before this loop.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: the adjustment loop assumes adding one always advances the particle count
- confidence: sure

## A finite product can permanently poison exact carry
- where: packages/quarks/src/carry.ts:13 (twoProduct)
- scenario: A host rate callback briefly returns 1e305 on a 1 ms write, then returns an ordinary rate such as 1000. The product passes the driver's finite check, but SPLIT * rate overflows, so the split produces NaN and both carry components become NaN. Every later valid frame remains poisoned and the emitter never recovers.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: splitting can overflow even when the original product is finite
- confidence: sure

## Dropping a source after removing its mix from a transport leaves emitters attached
- where: packages/quarks/src/source.ts:76 (drop)
- scenario: Put two emitters with no cued voices on one source, remove the mix from its transport, then drop the source. The first emitter detaches, but Binding.drop eventually calls mix.drop(subject), which throws for a removed mix. The source loop stops there and the second emitter remains in both the source and the driver's attachment map. Source teardown should attempt every emitter even when one binding's teardown throws.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: source-wide teardown stops on the first binding error
- confidence: sure

## A burst queued during emission can run in the current write
- where: packages/quarks/src/drive.ts:274 (write)
- scenario: A particle behavior on emitter A calls emitter B's burst method while A is spawning. When B was attached after A, its queued burst is consumed in the same write. When B was attached before A, it waits until the next write. The API promises the next write regardless of attachment order.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: the emission loop consumes the live burst queue one subject at a time
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 11 findings, files read: 6 -->
