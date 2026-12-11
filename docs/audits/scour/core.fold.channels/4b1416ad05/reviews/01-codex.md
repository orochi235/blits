## Standalone fold shares arrays inside replacement objects with the input delta
- where: src/engine/fold/stack.ts:46 (fold)
- scenario: Use `kit<{ route?: { points: number[] } }>({ route: last() })` and fold one delta with `route: { points: [10, 20] }`. Writing to the returned route's points changes the input delta's points too. The schema promises the returned pose shares no array with a delta or the kit.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/mix/debug/clone.ts
- size: function
- cause: first and merged retain plain replacement objects by reference
- confidence: sure

## A weight signal can reuse an input value reported before the subject's probe
- where: src/engine/fold/weigh.ts:252 (base)
- scenario: Probe two subjects on an active keys lane weighted by an `input(read, [gain])` over a `level`. On a later frame, let the signal start using `setting.keep` for the first subject when a probe of the second fills the lane. The lane invalidates and saves the first subject's successful weight read. Change `gain` before probing that first subject, without syncing. The first probe uses the saved pre-change weight, while a second probe can see the new gain at the same mix time.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: the lane handoff checks the frame and seek but ignores reported input changes
- confidence: likely

## Standalone fold types a replacement field as present when no delta supplies it
- where: src/engine/fold/stack.ts:18 (fold)
- scenario: `fold(kit<{ label: string }>({ label: last<string>() }), []).label.toUpperCase()` typechecks and throws. An empty delta list leaves the field absent, so the kit or read type needs to require handling that absence.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/channels.ts
- size: design
- cause: the kit accepts a replacement channel for a required pose field and fold returns that pose type
- confidence: sure

## Files read
src/engine/fold/channels.ts
src/engine/fold/stack.ts
src/engine/fold/weigh.ts
<!-- done: 3 findings, files read: 3 -->
