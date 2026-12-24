## The checker rejects independent copies of a callback's mutable data
- where: src/testing/deep.ts:310 (equal), src/testing/deep.ts:224 (snapshot)
- scenario: A patch keeps a callback created by a factory as state, with a writable numeric count on the function. Its clone calls the same factory with the current count, giving the copy the same behavior and initial count with independent storage. checkPatch reports that clone gives unequal state because the functions have different identities. The same comparison treats two freshly initialized states from that factory as different starts, so the checker skips its step repeatability check even when the counts match.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: design
- cause: callable identity substitutes for comparing callable state outside mutation checks
- confidence: sure

## Files read

src/testing/deep.ts

<!-- done: 1 findings, files read: 1 -->
