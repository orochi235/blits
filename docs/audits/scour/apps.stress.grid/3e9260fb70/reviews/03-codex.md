## Digest rejects valid relative directory names that start with a hyphen
- where: apps/stress/src/cli.ts:6 (digest dispatch)
- scenario: A user runs the documented digest command with a capture moved to a relative directory called `-baseline`. The directory operand triggers the usage error and exit 2 instead of opening its capture files.
- evidence: read
- severity: low
- fix:
- size: line
- cause: directory operand treated as an option
- confidence: sure

## Digest silently reads the working directory for an explicitly empty path
- where: apps/stress/src/cli.ts:10 (digest dispatch)
- scenario: From inside a saved capture, a shell script invokes the digest CLI with a quoted run-directory variable that is set to the empty string. The explicit empty operand passes validation, and `digest` joins it with `frames.jsonl` and `findings.json`, so the command succeeds with statistics from the current capture. An empty operand should produce a usage error, with the current directory used only when the operand is omitted.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty directory operand accepted
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/rng.ts

<!-- done: 2 findings, files read: 5 -->
