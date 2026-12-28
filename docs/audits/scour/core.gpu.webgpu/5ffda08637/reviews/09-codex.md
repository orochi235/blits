## Re-registering subjects from the field callback dispatches with mismatched rows
- where: src/gpu/buffers.ts:69 (Buffers.subjects)
- scenario: A host's field callback registers a replacement list once, for example when the first field is requested after a scene swap. The upload continues with the old list, and dispatch subsequently uses the replacement list and its length with the old table and subject data. The current fold should be abandoned and rebuilt for the replacement registration.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: upload checks closure but not registration changes during callbacks
- confidence: sure

## Pipeline creation errors can be logged without their actual diagnostic
- where: src/gpu/compile.ts:68 (compile)
- scenario: A valid shader module reports zero compilation messages, but asynchronous pipeline creation rejects with a device or pipeline error. Joining the empty message list yields an empty string, so the log omits the rejection reason even though it is available.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty compilation messages suppress rejection text
- confidence: sure

## A cached stand-in can exceed buffer limits after the subject list grows
- where: src/gpu/kernels.ts:107 (Kernels.choose)
- scenario: Compile a shader that declares 40 subject fields for a small particle list. Retire it, register one million particles on a device with a 128 MiB storage binding limit, and cue a new shader with one field for the same channel. While the new kernel compiles, the current layout passes the bounds check, but the cached stand-in still needs 160 MB for its old subject struct. The upload ultimately throws from channel(), instead of skipping that stand-in and allowing a smaller cached kernel or the CPU to serve the frame. The same selection gap applies to the stand-in's full output layout.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/bounds.ts
- size: function
- cause: candidate selection checks channels but not the cached kernel's buffer footprint
- confidence: sure

## Shader edits can enqueue an unbounded compilation backlog
- where: src/gpu/kernels.ts:76 (Kernels.choose)
- scenario: A live shader preview replaces a shader patch after each edit and calls channel() each frame. Each replacement has a new runner key. If the browser compiles more slowly than edits arrive, every edit immediately starts another compile and retains its entry and generated shader until settlement, including superseded versions. The completed and failed caches are capped, but the in-flight queue also needs backpressure so old edits cannot build up ahead of the current preview indefinitely.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: deduplication without admission control for distinct pending kernels
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/compile.ts
src/gpu/engine.ts
src/gpu/kernels.ts
src/gpu/stand-in.ts
src/gpu/submit.ts
src/gpu/webgpu.ts

<!-- done: 4 findings, files read: 7 -->
