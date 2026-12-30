## Multiple pooled Buffer views can hide nondeterministic patch steps
- where: src/testing/deep.ts:324 (equal)
- scenario: A Node patch's state factory makes two small Buffer.from([0]) values and keeps both views in state. The fresh states used for the two step runs have the same visible bytes, but the views land at different offsets in Node's pool. When each pair shares a pool, equal compares absolute offsets and rejects the starts as different. checkPatch then skips the same-start step comparison, so a step that writes an incrementing outer counter to a separate state field can escape its nondeterminism diagnostic. Pool placement should not decide whether the two runs started alike.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absolute backing-buffer offsets used for view-only state
- confidence: sure

## Files read

src/nest.ts
src/refuse.ts
src/shared.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 1 findings, files read: 5 -->
