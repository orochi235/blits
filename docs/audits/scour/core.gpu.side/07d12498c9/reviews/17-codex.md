## A field callback can recursively fold a dirty motion until the stack overflows
- where: src/gpu/side.ts:286 (refresh)
- scenario: Fold a spring alongside a shader with subject fields. Retarget the spring, touch the shader's fields, and let fieldsOf read side.channel('x'). The old mirror is still stirred because its prepare runs in place(), after fieldsOf. The nested channel call bypasses the same-frame check, reenters fieldsOf before the field upload is cached, and repeats. A nested lookup should return without restarting the in-progress fold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reentry guard depends on mirror dirtiness
- confidence: sure

## Relisting from a motion initializer leaves the removed subject's first stretch cached
- where: src/gpu/side.ts:310 (refresh)
- scenario: Register a subject for a spring whose from callback replaces the registration with an empty list. subjects() tries to forget the old subject while freshRun is still computing its first stretch. freshRun then caches it, and the rebuild clears the mirror without revisiting that old list. Re-registering the subject reuses the abandoned first stretch instead of initializing it again, and closing with the empty list cannot reclaim it.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: function
- cause: registration cleanup runs before the abandoned fold finishes
- confidence: sure

## An abandoned fold logs CPU fallback warnings and consumes their deduplication keys
- where: src/gpu/reasons.ts:45 (Reasons.note)
- scenario: Cue a CPU-only voice alongside a GPU shader, then have the shader's fieldsOf callback throw. The failed attempt leaves the published reasons unchanged, but logs the new CPU fallback and adds it to told before the field callback runs. After fieldsOf is repaired, the first completed fold with that fallback cannot emit its warning. A registration replaced during the fold can similarly log a warning for channels the replacement registration folds successfully.
- evidence: read
- severity: low
- fix:
- size: function
- cause: warnings are emitted before fold reasons are committed
- confidence: sure

## Files read

src/gpu/mirrors.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/submit.ts

<!-- done: 3 findings, files read: 4 -->
