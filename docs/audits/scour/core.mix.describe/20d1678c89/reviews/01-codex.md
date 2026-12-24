## The outline omits channels declared with numeric keys
- where: src/engine/mix/describe.ts:71 (outlineOf)
- scenario: Use a pose type `{ 0: number }`, a kit `{ 0: sum() }`, and a patch that returns `{ 0: 1 }` with `writes: [0]`. The voice resolves the numeric key to kit channel `"0"` and writes it, but the outline lists the channel and reports an empty writes list for the voice. It should report `["0"]`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: runtime key normalization omitted before matching kit names
- confidence: sure

## Files read

src/engine/mix/describe.ts

<!-- done: 1 findings, files read: 1 -->
