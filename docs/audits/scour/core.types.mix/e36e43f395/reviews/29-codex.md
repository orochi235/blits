## A reusable pull buffer can include a nullable channel the declaration promises to exclude
- where: src/types/mix.ts:224 (Columns)
- scenario: Give a mix pose fields `x: number` and `label: number | null` and a kit whose label rests at null. Build a reusable buffer object with a Float64Array for each field and pass that variable to `pull`. The numeric x makes the variable structurally assignable because Columns removes the label key entirely. Pull sees both keys and throws when it writes the null label. The buffer should be rejected at compile time.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: design
- cause: excluded keys are erased instead of forbidden
- confidence: sure

## The close contract omits that closing a GPU mix permanently ends GPU output
- where: src/types/mix.ts:723 (Mix.close)
- scenario: A host using the GPU engine calls close to remove the mix from the debugger and continues syncing, relying on the documented promise that the mix still plays. CPU probes continue, but unregister calls the GPU close hook, which closes the GPU side and its buffers. The close contract should identify this teardown so a host does not use close solely to unlist a mix it still draws from.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: close documentation describes the registry effect only
- confidence: sure

## Files read

src/types/mix.ts

<!-- done: 2 findings, files read: 1 -->
