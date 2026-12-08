## A write error below the high-water mark can go unhandled
- where: apps/stress/src/records.ts:18 (createRecorder)
- scenario: Pass a new file write stream targeting an unwritable path, write a short header, await drain, then await another I/O operation before sending the first record. Drain resolves immediately below the high-water mark. When the file open fails, the stream has no error listener yet and terminates the process instead of making the failure available through the recorder.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: stream errors are observed only during backpressure or end
- confidence: sure

## A closed stream can leave a drain promise pending forever
- where: apps/stress/src/records.ts:36 (createRecorder)
- scenario: Write enough data to trigger backpressure, await drain, then have the owner of the writable destroy it without an error. It emits close without drain or error, so the promise never settles. The caller should receive a premature-close failure.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: drain wait ignores stream closure
- confidence: sure

## Ending a recorder leaves listeners attached to the writable
- where: apps/stress/src/records.ts:40 (createRecorder)
- scenario: An owner retains the writable after recorder.end resolves. The default finished promise leaves its end, finish, error, and close listeners attached, even though the recorder is done. Repeated end calls add another set each time.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: finished listener cleanup is disabled by default
- confidence: sure

## A small byte cap can be exceeded by the cap marker itself
- where: apps/stress/src/records.ts:28 (createRecorder)
- scenario: With cap 10, writing the first record at frame 0 emits the 13-byte capped marker. The recorder should keep output within the supplied cap, including when the marker cannot fit.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the marker write has no byte-budget check
- confidence: sure

## Writing an undefined value produces invalid JSONL
- where: apps/stress/src/records.ts:24 (createRecorder)
- scenario: A caller passes an absent optional record as undefined, which write accepts as unknown. JSON.stringify returns undefined and interpolation writes the literal line undefined. A later JSON parser throws. The recorder should reject the value before writing or explicitly support an encoding for it.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: unchecked undefined serialization result
- confidence: sure

## The grid can choose extra columns that make cells less square
- where: apps/stress/src/paint.ts:10 (tiling)
- scenario: Four cells on a 110-by-100 canvas get three columns and two rows, making each cell roughly 37 by 50 and leaving two slots empty. Two columns and two rows fill the canvas with 55-by-50 cells, which are closer to square.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: rounding columns up without comparing the resulting cell proportions
- confidence: sure

## The digest command throws on a missing run directory
- where: apps/stress/src/cli.ts:9 (digest dispatch)
- scenario: Run stress digest with a mistyped directory, or run the no-argument form from the repository root. The synchronous ENOENT escapes as an uncaught exception with an internal stack trace. The CLI should report that frames.jsonl could not be read from the requested directory and exit with a failure status.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: digest dispatch handles argument count but lets input errors escape
- confidence: sure

## Picking from an empty array silently returns undefined as T
- where: apps/stress/src/rng.ts:21 (rng.pick)
- scenario: Pass a string array after a filter removes all its entries. The method signature promises a string, but it indexes slot zero and returns undefined. A caller can then throw on an ordinary string operation. The API should represent the empty case or reject it at the pick.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: unchecked array indexing hidden by a type assertion
- confidence: sure

## Files read
apps/stress/src/cli.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/records.ts
apps/stress/src/rng.ts
<!-- done: 8 findings, files read: 5 -->
