## Recorder backpressure waits forever if the stream closes before draining
- where: apps/stress/src/records.ts:36 (createRecorder.drain)
- scenario: A caller fills a slow Writable past its high-water mark and awaits drain(), then cancels the sink with destroy() without an error → the sink emits close without drain or error, leaving the promise pending. The waiter should reject on premature close.
- evidence: read
- severity: low
- size: function
- cause: waits only for drain or error
- confidence: sure

## Recorder leaves write errors unhandled when the queue stays below the high-water mark
- where: apps/stress/src/records.ts:36 (createRecorder.drain)
- scenario: A windowed run writes its small header to a file on a full filesystem, then yields for backpressure with the queue below the high-water mark → drain() returns without attaching an error handler and the asynchronous write error can terminate the process before end() attaches finished(). The run should receive the stream failure and execute its cleanup.
- evidence: read
- severity: medium
- size: function
- cause: stream errors observed only while waiting for drain or end
- confidence: sure

## A small recording cap can be exceeded by the cap marker alone
- where: apps/stress/src/records.ts:28 (createRecorder.write)
- scenario: A caller sets a ten-byte cap and writes its first record → the recorder writes the 13-byte default cap marker even though its documented byte limit includes the marker. It should keep output within the cap or reject a cap too small to support its marker.
- evidence: read
- severity: low
- size: function
- cause: reserved marker space never checked against the cap
- confidence: sure

## Recorder writes invalid JSON lines for undefined records
- where: apps/stress/src/records.ts:24 (createRecorder.write)
- scenario: A caller passes an optional lookup result that is undefined to write(), whose declared input is unknown → interpolation writes the literal line undefined, which JSON.parse rejects. The recorder should reject the value or encode it as valid JSON before writing.
- evidence: read
- severity: low
- size: line
- cause: unchecked JSON.stringify result
- confidence: sure

## Ending a recorder leaves completion listeners attached
- where: apps/stress/src/records.ts:40 (createRecorder.end)
- scenario: A caller retains a completed sink to inspect it and calls end() again from a separate cleanup path → each finished() call leaves another set of event listeners attached to that sink after settling. Repeated calls accumulate listeners and can trigger a listener-limit warning. Completion should remove its listeners.
- evidence: read
- severity: low
- size: line
- cause: finished defaults to retaining listeners after settlement
- confidence: sure

## Digest mistakes unsupported options for run directories
- where: apps/stress/src/cli.ts:9 (digest dispatch)
- scenario: Run `npm run stress -- digest --help` → the CLI tries to read `--help/frames.jsonl` and exits with an uncaught filesystem error. The command's argument validation should report usage and exit 2 for an unsupported flag.
- evidence: read
- severity: low
- size: function
- cause: digest validates argument count only
- confidence: sure

## Tiling can turn a near-square grid into thin strips
- where: apps/stress/src/paint.ts:10 (tiling)
- scenario: Draw three cells on a 700-by-500 canvas → the helper picks three columns and one row, giving cells about 233 by 500. Two columns and two rows support the same three cells at 350 by 250, substantially closer to square as the helper promises.
- evidence: read
- severity: low
- size: function
- cause: rounds the continuous column estimate up without checking the resulting integer row count
- confidence: sure

## Random pick promises a value for an empty selection
- where: apps/stress/src/rng.ts:21 (rng.pick)
- scenario: A scenario passes a filtered string array with no matches → pick returns undefined as a string, so a caller can immediately throw when using a string method despite the declared return type. The API should expose the empty case or enforce a nonempty input.
- evidence: read
- severity: low
- size: function
- cause: unchecked empty array index hidden by a type assertion
- confidence: sure

## Files read
apps/stress/src/cli.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/records.ts
apps/stress/src/rng.ts

<!-- done: 8 findings, files read: 5 -->
