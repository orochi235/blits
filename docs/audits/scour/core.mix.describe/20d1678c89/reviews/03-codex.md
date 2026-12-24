## The outline drops numeric channel keys from a voice's writes
- where: src/engine/mix/describe.ts:71 (outlineOf)
- scenario: Use the custom patch from `test/engine/voice/voice.test.ts` that declares `writes: [0]` against `kit({ 0: sum() })`. The patch folds into channel `0`, and the outline lists the channel as `"0"`, but the voice's `writes` is empty because the set contains the number `0` and the filter looks up the string `"0"`. The voice should report `writes: ["0"]`.
- evidence: read
- severity: medium
- fix: src/engine/mix/describe.ts
- size: line
- cause: type assertion used in place of channel key normalization
- confidence: sure

## Files read

src/engine/mix/describe.ts

<!-- done: 1 findings, files read: 1 -->
