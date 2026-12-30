## A callback can recursively start the same GPU fold while its mirror is dirty
- where: src/gpu/side.ts:286 (GpuSide.refresh)
- scenario: Fold a mix with a motion and a shader that reads registered subject fields. Retarget the motion externally, and call mix.touch() after updating a shader field. Have fieldsOf consult side.channel() for a channel that it uses when choosing its field values. On the ensuing fold the existing mirror is stirred, and fieldsOf runs before place() prepares its rows and before submit() drains them. The nested call sees the same frame and registration but the still-stirred mirror lets it enter dispatch again. The field upload has not recorded its new revision yet, so it calls fieldsOf again until the stack overflows. A channel read during a fold should reuse the in-flight result policy without starting the same fold again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the refresh guard treats mirror dirtiness as permission to reenter an active fold
- confidence: sure

## A relist inside a motion initializer leaves the removed subject's first run cached
- where: src/gpu/mirrors.ts:121 (Mirrors.of)
- scenario: Register a numeric ID on a GPU-only motion with a from callback that replaces the registration with an empty list while initializing that ID. The relist attempts to forget the cached first run before freshRun has stored it. The abandoned construction then stores that run, and the rebuild clears the mirror without revisiting that ID. Re-register the same ID with a changed host starting value and its next fold uses the abandoned value. Repeating the sequence for new IDs also leaves one strongly retained run per ID.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/numbering.ts, src/values/motion/motions.ts
- size: design
- cause: first-run cache writes outlive the registration that authorized them
- confidence: sure

## A fold without stack diagnostics can leave a fake overflow flag for the next diagnostic fold
- where: src/gpu/submit.ts:49 (submit)
- scenario: In development, fold a one-subject RGBA stack channel twice while its first diagnostic copy is mapping. The second fold leaves its unread flag at word 4. Next fold only an ordinary vec(4) and scalar channel over the same subject. Both layouts need five words and Buffers.sized reuses the output and its COPY_DST usage, so the scalar can write a nonzero float into word 4. Return to the original stack layout after the map settles. StackWarnings.before sees the retained unread record and skips zeroing word 4. The diagnostic interprets the scalar's bits as stack overflow even if the stack never exceeded its layer limit.
- evidence: read
- severity: low
- fix: src/gpu/stack-warnings.ts
- size: function
- cause: non-diagnostic submissions skip invalidating the diagnostic flag layout
- confidence: sure

## Files read

src/gpu/mirrors.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/submit.ts

<!-- done: 3 findings, files read: 4 -->
