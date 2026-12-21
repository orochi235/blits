## Lane copyout exposes an inherited replacement when the subject has no value
- where: src/engine/lanes/pull/copyout.ts:58 (copier), src/engine/lanes/pull/copyout.ts:93 (loop)
- scenario: Use the inherited output pose pattern from test/engine/lanes/pull/copyout.test.ts with an optional rest-less color replacement channel, giving the prototype a default tint. Once the tint is laned, probe into that output for a tracked subject with no tint contribution. The absent branch leaves the prototype's tint visible, even if it deletes an own tint from an earlier probe. The general fold shadows the inherited value with undefined so the subject reads as having no tint.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts
- size: function
- cause: deletion alone cannot clear an inherited field
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/written.ts

<!-- done: 1 findings, files read: 2 -->
