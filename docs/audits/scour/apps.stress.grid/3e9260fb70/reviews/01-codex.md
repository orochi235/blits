## Digest rejects a capture path printed by the runner
- where: apps/stress/src/cli.ts:6 (top-level digest dispatch)
- scenario: Run `npm run stress -- idle --frames 1 --root -captures` and pass the printed `-captures/<run>` path to `npm run stress -- digest` as its directory argument. The runner accepts the root and prints a relative path beginning with a dash, but digest rejects that path as usage error 2 before opening the capture.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: leading-dash test treats all directory operands as flags
- confidence: sure

## Run failures escape the CLI as uncaught exceptions
- where: apps/stress/src/cli.ts:22 (top-level run dispatch)
- scenario: In a directory containing a regular file named `capture`, run `npm run stress -- idle --frames 1 --root capture`. The accepted flags reach the runner's recursive mkdir, which throws EEXIST. The CLI lets the rejection escape to Node's uncaught exception handler, exposing a stack trace instead of reporting a command error with the failed path, as the digest branch does for filesystem errors.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: no error handler around the run entry point
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/rng.ts

<!-- done: 2 findings, files read: 5 -->
