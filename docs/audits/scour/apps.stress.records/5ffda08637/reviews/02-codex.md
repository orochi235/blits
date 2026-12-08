## A cap smaller than the marker still writes past the byte limit
- where: apps/stress/src/records.ts:28 (createRecorder)
- scenario: Create a recorder with a 10-byte cap and write `{}` at frame 0. The reservation check immediately caps it, but the 13-byte marker is written anyway. The output should stay within 10 bytes.
- evidence: read
- severity: low
- fix: apps/stress/test/records.test.ts
- size: function
- cause: unconditional marker write
- confidence: sure

## A destination that closes under backpressure leaves drain pending
- where: apps/stress/src/records.ts:36 (createRecorder)
- scenario: Write to a destination that applies backpressure, call `drain()`, then have the destination destroy itself without an error. It emits `close` and will never emit `drain`. The caller remains suspended instead of receiving a premature-close error.
- evidence: read
- severity: medium
- fix: apps/stress/test/records.test.ts
- size: function
- cause: drain wait ignores premature close
- confidence: sure

## Column rounding leaves empty slots and makes cells less square
- where: apps/stress/src/paint.ts:10 (tiling)
- scenario: Tile four cells in a 1000 by 900 drawing area. The function chooses three columns and two rows, leaving two slots empty and making each cell roughly 333 by 450. Two columns and two rows give 500 by 450 cells and fill all four slots, closer to the documented square-cell objective.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional ceiling before evaluating cell aspect ratio
- confidence: sure

## Non-serializable top-level values can corrupt the JSONL output
- where: apps/stress/src/records.ts:24 (createRecorder)
- scenario: Pass an optional record whose value is `undefined`. The public write method accepts it, and interpolation turns the serializer's undefined result into the literal line `undefined`. The recorder should reject the value without writing an invalid JSON line that breaks subsequent parsing.
- evidence: read
- severity: low
- fix: apps/stress/test/records.test.ts
- size: line
- cause: interpolation of missing serialization result
- confidence: sure

## A write error outside a backpressure wait can become an uncaught stream error
- where: apps/stress/src/records.ts:30 (createRecorder)
- scenario: A caller writes a small record below the stream's high-water mark, awaits `drain()`, and yields for more work before calling `end()`. If the write reports a disk-full error during that gap, the recorder has no error listener and Node raises an uncaught stream error. The recorder should capture the write failure and make it available to the caller's awaited operation.
- evidence: read
- severity: medium
- fix: apps/stress/test/records.test.ts
- size: function
- cause: stream error handling exists only during waits
- confidence: sure

## Digest interprets unsupported flags as directory names
- where: apps/stress/src/cli.ts:6 (top-level digest dispatch)
- scenario: Run `npm run stress -- digest --root`. The digest branch accepts the flag-shaped token as its directory and throws trying to open `--root/frames.jsonl`. The CLI should print digest usage and exit 2 for an unreadable flag, as the stress CLI documentation specifies.
- evidence: read
- severity: low
- fix:
- size: line
- cause: digest validates argument count only
- confidence: sure

## Picking from an empty typed array returns an undeclared undefined
- where: apps/stress/src/rng.ts:21 (rng)
- scenario: Filter a list of strings to eligible items and pass the resulting empty list to `pick`. The method says it returns a string, but returns undefined at index zero, so calling a string method on the result throws. The API should explicitly reject empty input or expose the empty result in its type.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked index asserted as an element
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/records.ts
apps/stress/src/rng.ts

<!-- done: 7 findings, files read: 5 -->
