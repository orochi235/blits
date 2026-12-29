## A rejected promise from expression setup escapes the fault handler
- where: apps/playground/src/blits/expr.ts:122 (compileIn)
- scenario: Enter `(async () => { throw new Error("setup failed"); })()` in a weight or fit code pane. Setup returns a rejected promise. The compiler reports “must be a function,” but the rejection also reaches the browser as an unhandled rejection. The field error should contain the failure.
- evidence: read
- severity: low
- fix:
- size: line
- cause: setup result rejected before a rejection handler is attached
- confidence: sure

## A forbidden blend option is silently discarded when it appears on a later member
- where: apps/playground/src/blits/cueBlend.ts:16 (cueBlend)
- scenario: Use the helper's two-member call as in the track test, with a typed `within: { x: 0, r: 2 }` on the second member's spec. It cues the member without the bound. Put the same field on the first member and it rejects the blend. The blend API expressly refuses bounds for every member. The same asymmetry applies to `replaces` and `as`.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: each member takes a full voice spec, but forbidden fields are checked on the shared spec alone
- confidence: sure

## An unrelated level edit invalidates a blend selector's cached read
- where: apps/playground/src/blits/expr.ts:226 (readsBy)
- scenario: Give a blend selector `(s, set) => { const state = set.keep(level, () => ({ reads: 0 })); return Math.min(1, ++state.reads * level("gain")(s)); }` and define both `gain` and `other`. With gain at 0.25, probe the blend, change only other, and probe the same subject again within the same mix frame. The selector has other registered as an input and runs again, advancing its kept state and changing the blend share even though the level it reads is unchanged. The same-frame read should be reused.
- evidence: read
- severity: low
- fix:
- size: function
- cause: any free level reference registers every composition level
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/spans.ts

<!-- done: 3 findings, files read: 6 -->
