## PatchState's signature makes the stateless patch callback mandatory
- where: site/src/api/print.ts:186 (object)
- scenario: Read the reference for `PatchState<I, S>`. Its `undefined extends S` branch in src/types/patch.ts declares `state?(subject: I): S`, so `PatchState<MySubject, void>` accepts an empty object. The method-printing branch drops the question mark and prints the same required method in both branches.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the method branch ignores the computed optional marker
- confidence: sure

## VecOf's printed tuple spread loses the conditional's parentheses
- where: site/src/api/print.ts:103 (type)
- scenario: Open the `VecOf` reference to see how the axes of `vec([sum(), sum(), quat()])` are combined. The spread in src/engine/fold/vec/vec.ts is `...(H extends Channel<infer V> ? ... : never)`. The printer emits `...H extends Channel<infer V> ? ... : never` inside the tuple because it concatenates the spread and its operand without precedence handling. The emitted tuple is invalid TypeScript.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: tuple spread prints its operand without grouping
- confidence: sure

## Signal's call-signature comment replaces its public contract
- where: site/src/api/entries.ts:222 (entry)
- scenario: Open the `Signal` reference to learn when `input` should be set. The interface comment in src/types/patch.ts explains the signal's range and when callers set `input`. Its separately documented call signature only explains `setting.state`. The entry takes that first signature's comment, so the interface summary and the explanation of `input` disappear from the rendered reference.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the first call signature takes precedence over the interface declaration
- confidence: sure

## Bare relative Markdown destinations are rejected as missing API entries
- where: site/src/api/prose.ts:13 (linkExports)
- scenario: A guide author writes `[Examples](examples)` on a page where that relative URL reaches a child route, or links a neighboring file with `[Download](example.json)`. Both ordinary Markdown URLs match the API-name pattern, so the plugin throws during build instead of preserving the destination.
- evidence: read
- severity: low
- fix: site/README.md
- size: design
- cause: relative URLs and named API links share an undifferentiated syntax
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 4 findings, files read: 6 -->
