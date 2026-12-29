## Trace rejects a replacement channel that can hold a number
- where: src/types/trace.ts:86 (NumberChannel)
- scenario: Use the `kit<{ v?: number | string }>({ v: last() })` shape accepted in `test/strict-types.test.ts` and trace a window where `v` first holds a number and then a label. `trace.of(subject, 'v')` fails to typecheck, although the trace reader already returns the numeric values and represents the label as NaN. The declared channel selection should accept this channel because it can hold a number.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: design
- cause: tests whether every non-null variant is numeric
- confidence: sure

## Transport wake listeners can fire repeatedly between syncs during a debugger hold
- where: src/types/transport.ts:170 (Transport.onWake)
- scenario: Subscribe to a shared transport's wakes, hold it, and set the hold rate to 0.5, 1, and 2 without syncing. The listener fires three times because each rate change moves the frame deadline. The shared case in `test/engine/mix/debug/hold.test.ts` asserts these three wakes, so the public once-until-sync guarantee needs to account for hold rate changes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: wake contract omits debugger deadline changes
- confidence: sure

## Files read

src/types/history.ts
src/types/trace.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 2 findings, files read: 4 -->
