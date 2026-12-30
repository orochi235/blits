## Census marks the history cut watermark as scratch even though pruning reads it on later calls
- where: src/engine/history/census.ts:465 (transportFields)
- scenario: On a shared transport with frame history and no tape or store, drop a mix, then sync twice without another frame cut. The first sync records the cut count in dropCuts. The second uses that count to skip checking whether frames land in the dropped mix's lifetime. Clearing dropCuts between calls as the census permits makes the second sync treat an already processed cut as new and take the lifetime-check path again for retained drops.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cross-call cut watermark classified as disposable
- confidence: sure

## Seeking before a voice first keeps state uses its later retention mode
- where: src/engine/history/census.ts:111 (voiceFields)
- scenario: Run a fading-in voice whose patch first calls setting.keep after its initial frames, then seek to before that first call. The voice still counts its records from the rebuilding seek as a stateful voice, so the fade reads differently from straight play, where it counts from the voice's start. The known failing seek test and docs/TODO.md describe this case.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts
- size: design
- cause: first keep transition survives a rewind without a historical stamp
- confidence: sure

## Prefix comparison lets an append-log back-reference point at the previous frame
- where: src/engine/history/host-equal.ts:22 (pairOutputPrefix)
- scenario: A checkDriver output log starts with an entry that references the log itself, then appends an ordinary entry next frame. Prefix comparison pre-pairs the two root arrays and accepts the entry without checking the root lengths. The baseline reuses the old saved entry, whose back-reference rebuilds the shorter previous log. A run with the same output on a shared transport then fails graph comparison against the corrupted baseline.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: cached prefix can contain references to the changing root
- confidence: sure

## Map and Set entries disable baseline prefix sharing for an entire append-only log
- where: src/engine/history/host-equal.ts:50 (equal)
- scenario: A checkDriver scene appends one Map of control values per frame and returns the accumulated log. Prefix comparison registers the temporary arrays created by spreading each Map in its returned object pairing. The baseline has no saved nodes for those temporary objects, so it rejects reuse on every frame and retains the full cloned log history, with quadratic storage as the number of frames grows. The same happens for Sets.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: temporary comparison nodes included in baseline reuse mappings
- confidence: sure

## A driver's toJSON method can hide output differences or throw during comparison
- where: src/engine/history/host-equal.ts:81 (equal)
- scenario: A driver returns a plain object with a numeric position and a toJSON method that only emits the driver's ID. Since native cloning refuses the method, the checker falls back to a clone that retains it. The equality check invokes the method and compares just the ID, so different positions on standalone and shared transports pass. A method that requires serializer context can also throw during a check even though the driver completed the frame.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: platform serialization shortcut also runs application methods on plain objects
- confidence: sure

## Host history conflates fixed-length and length-tracking typed array views
- where: src/engine/history/host-equal.ts:54 (equal)
- scenario: In a runtime with resizable ArrayBuffer, a host input switches from new Uint8Array(buffer, 0, 4) to new Uint8Array(buffer) while buffer is four bytes long. Both copied views have the same offsets, lengths and backing bytes, so the next frame snapshot is skipped. A patch that takes its own structured clone and resizes that clone's buffer to eight bytes can distinguish the two inputs. Replaying the second frame supplies the old fixed-length view and gives four where live play gave eight.
- evidence: read
- severity: low
- fix:
- size: function
- cause: comparison omits observable view length tracking
- confidence: likely

## Checker equality skips symbol-keyed fields retained by the output snapshot
- where: src/engine/history/host-equal.ts:100 (equal)
- scenario: A driver returns a plain record with a shared formatter function and a position under a shared Symbol key. The function sends the snapshot through the fallback copier, which retains the symbol key. If only that position changes while paused, sameOutput compares the string keys and reports that the output held still.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: equality visits string keys only
- confidence: sure

## Files read

src/engine/history/census.ts
src/engine/history/host-equal.ts
src/engine/history/then.ts

<!-- done: 7 findings, files read: 3 -->
