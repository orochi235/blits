## Laned copyout exposes an inherited value for a rest-less channel with no contribution
- where: src/engine/lanes/pull/copyout.ts:58 (copier), src/engine/lanes/pull/copyout.ts:93 (loop)
- scenario: Probe into an output object that inherits a default tint, using the prototype-backed output pattern in test/engine/lanes/pull/copyout.test.ts. Use a laned color(last()) channel and let its only tint voice fall below the replacement band while another channel keeps the subject active. Both laned copiers delete any own tint and leave the inherited tint visible, so the caller reads a color that no voice contributed. The general fold shadows the inherited tint with undefined, as required for a rest-less channel with no contribution.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absence handling deletes the own property without shadowing the inherited value
- confidence: sure

## Files read

src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/written.ts

<!-- done: 1 findings, files read: 2 -->
