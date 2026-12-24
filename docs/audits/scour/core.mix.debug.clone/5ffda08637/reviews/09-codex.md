## A watched pose splits a shared object when one reference passes through a class instance
- where: src/engine/mix/debug/clone.ts:133 (copied)
- scenario: Use the documented class-instance pose channel for a value such as a `Marker` with an own `point` field, and return that same plain point in a second channel. A debugger snapshot should flatten the marker and preserve `pose.marker.point === pose.point`, as structuredClone does for the whole pose. The native call clones the marker in isolation, and the plain-object path separately clones the point. The snapshot has two points.
- evidence: read
- severity: medium
- size: design
- cause: the native fallback clones one subgraph outside the current alias table
- confidence: sure

## Replacing the last watcher from its callback lets the same frame be recorded again
- where: src/engine/mix/debug/frame.ts:46 (FrameDelivery.delivering)
- scenario: Register one watcher, sync and probe, then sync again to deliver that frame. Inside the callback stop the subscription, register a replacement, and probe the same mix. The outer sync has yet to advance the clock. Stopping the last watcher discards its tap, and the new tap's delivery instance cannot see that the current sequence is already being delivered. The probe records that sequence again, so the next sync delivers it to the replacement. The existing reentrant probe rule delivers a frame once, including when a watcher changes subscriptions during delivery.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: in-flight delivery state has the lifetime of a subscription group
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/frame.ts
<!-- done: 2 findings, files read: 2 -->
