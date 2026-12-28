## Watched probes drop symbol-keyed fields from plain records
- where: src/engine/mix/debug/clone.ts:24 (clonePose)
- scenario: Watch a mix whose probe returns a plain record with an enumerable symbol-keyed field, such as a record-valued channel carrying `{ x: 1, [tag]: 2 }`. The watcher receives the string-keyed field but reads undefined through `tag`. The Cloned type and the corresponding Behavior decision explicitly promise these fields on plain records.
- evidence: read
- severity: medium
- size: line
- cause: pose snapshots leave symbol copying disabled
- confidence: sure

## A watcher can keep one sync draining frames forever
- where: src/engine/mix/debug/frame.ts:63 (FrameDelivery.send)
- scenario: Register a watcher that advances the mix to the next host timestamp, probes a subject, and advances it one more timestamp on every delivery. Start with a pending probe and call sync. The first nested sync advances the visit, the probe records a frame, and the second nested sync flushes it into the in-progress delivery's backlog. Every queued callback repeats those steps. The outer sync never returns because the loop drains the live backlog. The watched-frame Behavior decision says reads made during follow-up delivery wait for the next move.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: reentrant deliveries extend the batch being drained
- confidence: sure

## A watched pose splits references shared by a class instance and a plain record
- where: src/engine/mix/debug/clone.ts:155 (copiedNative)
- scenario: Use the documented class-valued channel support with an ordinary data class such as `class Part { constructor(public position: { x: number }) {} }`. Return a record-valued channel containing `{ part: new Part(position), position }`. The watched snapshot flattens the class as promised but produces two different copies of position, so an edit to the snapshot through one path is invisible through the other. A structured clone of the whole record preserves that shared reference.
- evidence: read
- severity: medium
- size: design
- cause: native cloning a subtree uses a separate identity table
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts

<!-- done: 3 findings, files read: 2 -->
