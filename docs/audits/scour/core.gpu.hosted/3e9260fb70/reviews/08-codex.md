## A hosted shader loses its last sample time when a seek undoes a subject drop
- where: src/gpu/hosted.ts:251 (Hosted.drop)
- scenario: With history enabled and a shader still running through the stand-in, fold a subject at 16 ms and 32 ms, drop it later, then seek back across the drop. The restored subject's next JS shader call counts dt from the voice origin because the drop erased its prior read. The seek should restore the pre-drop read state and apply the usual seek-back adjustment, as Reads does for a per-subject weight signal.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: hosted drop discards read history
- confidence: sure

## CPU fallback loses the clock from a hosted shader's accepted samples
- where: src/gpu/hosted.ts:215 (Hosted.commit)
- scenario: Fold a shader with numeric weight through a stand-in for several advancing frames without probing its subject on the CPU. If the next fold cannot bind the hosted rows after registering more subjects, the CPU probe of an existing subject receives dt from its original start. The accepted hosted sample for that subject should carry across the fallback, as accepted GPU weight reads do.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/met.ts
- size: design
- cause: committed hosted clocks are private to Hosted
- confidence: sure

## Expired motion references accumulate while registered subjects stay fixed
- where: src/gpu/mirrors.ts:88 (Mirrors.of)
- scenario: Keep the same registered subjects and repeatedly cue fresh spring patches, letting each finish and releasing its handle. The mirrors detach as voices leave and the patches can be collected, but each WeakRef object stays in the set until the subject list changes or the GPU side closes. A long-running mix with a stable list should reclaim expired entries during this workload.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: dead weak references swept only on relist
- confidence: sure

## A motion initializer can attach a watch after the GPU side closes
- where: src/gpu/mirrors.ts:85 (Mirrors.of)
- scenario: A spring's from callback closes its GPU side when the first GPU fold meets a registered subject. Mirror construction calls the initializer before installing its watch and before Mirrors registers it. Close therefore misses the new mirror, and construction then attaches a listener to a patch the host may retain and reuse. The closed side should leave that patch unwatched.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/prepare.ts
- size: function
- cause: mirror published after callback-triggered teardown
- confidence: sure

## Closing during a due motion release can allocate GPU buffers after teardown
- where: src/gpu/prepare.ts:174 (prepare's place callback)
- scenario: An already folded tween has a due retarget whose ms callback closes its GPU side. The callback runs in Mirror.prepare during place(), after the side's final off check. The dispatch then enters submit on the closed buffer manager and can allocate new GPU buffers and attempt to bind a missing subject buffer. Close should prevent further allocation and dispatch.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: line
- cause: final close check precedes motion callbacks
- confidence: sure

## Stand-ins that cannot fit still call initializers for previously unseen motion subjects
- where: src/gpu/prepare.ts:90 (prepare)
- scenario: Use the buffer-limit stand-in case from gpu-stand-in.test.ts, then register an additional subject the spring has never met before requesting the over-limit fold. Mirror construction calls the spring's from or to initializer and caches its first run before Hosted.place can reject the frame's layout. If the initializer throws, it also aborts candidate selection before the capacity check. An over-limit stand-in should leave the subject's initialization until a read that can use it.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts, src/gpu/mirror.ts
- size: design
- cause: mirror construction precedes candidate capacity checks
- confidence: sure

## Closing from a hosted shader callback leaves hosted rows retained
- where: src/gpu/hosted.ts:146 (Hosted.place)
- scenario: In the stand-in path, the JS shader calls side.close() from at. Close clears hosted state, but Hosted.values then stages the read and Hosted.place saves the full per-subject output array again. The side exits before submission and subsequent close calls do nothing, so a host retaining the closed side still retains those rows. The callback-triggered close should release them.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: staged data republished after clear
- confidence: sure

## A hosted shader counts silent frames into the next visible sample's dt
- where: src/gpu/hosted.ts:176 (Hosted.values)
- scenario: Fold a shader with a per-subject weight signal returning 1 at 16 ms, 0 at 32 ms, and 1 at 48 ms. Probing the same sequence on the CPU records the silent probe at 32 ms without calling at, so at receives dt = 16 ms on return. The hosted path skips recording the silent probe and gives at dt = 32 ms.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: silent skip bypasses clock bookkeeping
- confidence: sure

## A shared motion can retain a detached mirror's listener after a failed fold and close
- where: src/gpu/mirrors.ts:93 (Mirrors.of)
- scenario: Two eligible voices share a tween patch on one GPU side. Constructing the second mirror detaches and removes the first from the ownership map, but both are still prepared. The first takes the watch back just before advancing its due retarget. If the retarget's host callback throws and the host closes the side after the failure, clear can detach only the second mirror. The tween retains the first mirror's listener and its subject rows after close.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts
- size: design
- cause: evicted mirror can reacquire an untracked watch
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 9 findings, files read: 4 -->
