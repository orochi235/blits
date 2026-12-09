## Digest rejects relative capture directories beginning with a hyphen
- where: apps/stress/src/cli.ts:6 (digest dispatch)
- scenario: Run a scenario with `--root -captures`, which the runner accepts, then pass the printed relative path `-captures/<run>` to `stress digest` → digest prints usage and exits 2 without opening the capture. The optional directory operand should accept the path the runner printed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: positional path treated as an option
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/rng.ts

<!-- done: 1 findings, files read: 5 -->
