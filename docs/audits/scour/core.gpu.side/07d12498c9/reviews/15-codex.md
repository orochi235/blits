## A motion initializer can cache a first stretch after its subject is unregistered
- where: src/gpu/mirrors.ts:121 (Mirrors.of)
- scenario: Register string subject "a" for a spring, then have its first `from` callback replace the GPU registration with ["b"] via `side.subjects()`. The relist tries to forget "a" while its initializer is still running. Once the initializer returns, the abandoned mirror caches "a"'s first stretch. The rebuilt fold and eventual close only see "b", so the old stretch survives and registering "a" later reuses it instead of initializing again.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: relist cleanup precedes cache writes from the abandoned fold
- confidence: sure

## A field callback can recursively dispatch the same dirty motion fold
- where: src/gpu/side.ts:286 (GpuSide.refresh)
- scenario: Fold a motion and a shader over registered subjects, retarget the motion, then call `mix.touch()` to update a shader field. Have the registered field callback query `side.channel('x')`, as a host can do when fetching related GPU state. The outer refresh has already claimed the frame, but its mirror stays dirty until `place()`, after the field callback. The nested query therefore starts the same refresh and invokes the same field callback before the upload cache is set. It recurses to a stack overflow instead of bounding the query while the fold is in progress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refresh cache guard permits same-registration reentry while mirrors are dirty
- confidence: sure

## The requested shader's fields can block a stand-in that fits
- where: src/gpu/side.ts:379 (GpuSide.dispatch)
- scenario: Compile a kernel for one scalar channel with no subject fields. On a device with a 128 MiB storage binding limit, register 100,000 subjects and cue a shader on that channel that declares 400 numeric fields and has a stateless JS fallback. The new kernel needs 160 MB for its subject fields, but the old kernel can host the shader by uploading its sampled values. The requested-layout check returns before stand-in selection, so the channel stays on the CPU even though the compiled stand-in fits.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts
- size: function
- cause: requested-kernel binding checks gate all stand-in candidates
- confidence: sure

## A stand-in refusal outlives the registration that caused it
- where: src/gpu/side.ts:444 (GpuSide.dispatch)
- scenario: While a replacement shader compiles, let its JS `at` use `setting.keep` only for subjects with a particular flag. One flagged subject makes the stand-in refuse that voice. Re-register only unflagged subjects while compilation is pending. The same voice is still excluded from hosting, so its channel stays on the CPU even though the stand-in can sample every remaining subject without state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject-dependent hosting refusal cached for the voice's lifetime
- confidence: sure

## Files read

src/gpu/mirrors.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/submit.ts

<!-- done: 4 findings, files read: 4 -->
