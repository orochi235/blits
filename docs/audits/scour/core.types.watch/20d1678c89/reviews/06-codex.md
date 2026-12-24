## Cloned pose types promise prototype getters that the snapshot omits
- where: src/types/watch.ts:246 (Cloned)
- scenario: Adapt the Tint class in test/engine/mix/debug/tap.test.ts to expose a stable computed accessor `get label() { return String(this.hue); }`. With a class instance as the channel value, `pose.tint.label.toUpperCase()` typechecks because the mapped type preserves the getter's string type, but the debugger snapshot copies only own enumerable data and the inherited getter is absent. The watched pose type should not guarantee that the property exists.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: mapped type cannot distinguish inherited accessors from own data
- confidence: sure

## Watched kinds documents an absent value where unnamed vectors get a synthetic kind
- where: src/types/watch.ts:66 (Watched.kinds)
- scenario: Use `vec(2, { rest: 0, merge: (a: number, b: number) => a + b })` as a channel. The vector has no channel kind, so a debugger following the declaration expects undefined and may use that to identify unspecified arithmetic. Registration supplies `vec(2)` as a display fallback. The declaration should describe that fallback so the debugger can handle it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: declaration omits vector display fallback
- confidence: sure

## The hold declaration omits the failure for a retained entry after close
- where: src/types/watch.ts:117 (Watched.hold)
- scenario: A debugger keeps an entry selected, the host closes its mix, and the debugger then calls `entry.hold()` before clearing its selection. Even with no existing hold and without a transport drop, the call throws because the entry is no longer registered, as covered by test/engine/mix/debug/watch.test.ts. The declaration should document this failure alongside the other listed throws.
- evidence: read
- severity: low
- fix:
- size: line
- cause: closed-entry guard missing from the public contract
- confidence: sure

## Files read
src/types/watch.ts
<!-- done: 3 findings, files read: 1 -->
