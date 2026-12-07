## A valid fallback in an any anchor cannot break a cycle in the wiring editor
- where: apps/playground/src/blits/anchor.ts:137 (waitsOnSelf)
- scenario: B starts at any of A's end or an independent C's start. Drag B's end onto A's start → the wiring editor rejects the edit as cyclic, though C can place B and B can then place A. The engine requires every branch of an any anchor to wait on the cycle.
- evidence: read
- severity: medium
- size: function
- cause: any members are flattened into mandatory dependencies
- confidence: sure

## A time-based query with an independent candidate is treated as cyclic
- where: apps/playground/src/blits/anchor.ts:148 (waitsOnSelf)
- scenario: B starts at the earliest start of voices tagged lead, with A and independently timed C carrying the tag. Drag B's end onto A's start → the editor rejects the wire even though the earliest resolver can take C's start and the engine's cycle check accepts that independent candidate.
- evidence: read
- severity: medium
- size: function
- cause: time-based resolver candidates are treated as mandatory dependencies
- confidence: sure

## A group move can strand a custom-mark query while retaining a marked candidate
- where: apps/playground/src/blits/anchor.ts:89 (losesAnchor)
- scenario: Three siblings carry the lead tag. The first and last cued define peak, and the middle one does not. A fourth sibling waits for peak with {"tag":"lead","resolver":"last"}. Move the last lead into another owner → the move is accepted because the first still defines peak, but playback now selects the middle voice and the waiting voice never starts.
- evidence: read
- severity: medium
- size: function
- cause: mark availability ignores the selected candidate
- confidence: sure

## A wire can create a cycle through an owner's implicit end
- where: apps/playground/src/blits/anchor.ts:155 (waitsOnSelf)
- scenario: Cue an owner with a child on score s, then a top-level voice B on s. Make the child's start wait for B's end using an explicit score query. Drag the owner's end onto B's start → the editor accepts the wire, but the owner cannot end until its child ends, and on compilation blits rejects B's cyclic placement.
- evidence: read
- severity: medium
- size: function
- cause: owner end dependencies omit its children
- confidence: sure

## A zero-period function patch is treated as having an empty pass in the marks and hits editors
- where: apps/playground/src/blits/composition.ts:205 (passOf)
- scenario: Load a valid function patch with period 0 and a custom mark or hit at 100 ms → its editor flags the time as past the pass and clamps edits to 0, although blits accepts finite nonnegative times for a patch with no positive duration.
- evidence: read
- severity: medium
- size: line
- cause: zero duration is reported as a fixed pass
- confidence: sure

## A custom mark named after an Object prototype property is incorrectly listed as present
- where: apps/playground/src/blits/timingBuilder.ts:127 (Builder.source)
- scenario: Query the custom mark "constructor" on voices with a common tag. One voice explicitly defines it and another has a marks object containing only peak → the graph omits the latter from its lacking list because its marks object inherits constructor. The engine checks for an own property and that voice never reports the mark.
- evidence: read
- severity: low
- size: line
- cause: inherited mark names count as authored marks
- confidence: sure

## Distinct custom mark anchors can collapse into one join edge
- where: apps/playground/src/blits/timingBuilder.ts:58 (Builder.edge)
- scenario: An all join waits on the same voice's "peak +100 ms" mark and on its "peak" mark plus a 100 ms offset → both leaves label their edge "its peak +100 ms", so the graph drops the second dependency even when it has a different time and determines when the join is met.
- evidence: read
- severity: low
- size: line
- cause: edge identity uses display text instead of semantic fields
- confidence: sure

## A large valid query graph can throw while computing its lead
- where: apps/playground/src/blits/timing.ts:163 (timingOf)
- scenario: Paste an all anchor with 3,000 tag-query members into a score with 64 voices, where each query matches the 63 other voices → the parser accepts the shallow join, but timingOf passes over 190,000 positional arguments to Math.max and can throw a RangeError when opening the timing graph.
- evidence: read
- severity: low
- size: line
- cause: unbounded edge array spread into a function call
- confidence: sure

## Cycle checks use row order even when a blend changes cue order
- where: apps/playground/src/blits/anchor.ts:133 (waitsOnSelf)
- scenario: Put voices D, A, C, B in that row order, with D and C in one blend and A and C tagged lead. Have B wait for the last lead's end, then drag B's end onto A's start → the editor thinks B follows C and accepts the edit. Compilation cues D and C together before A, so B follows A and blits rejects the cycle.
- evidence: read
- severity: medium
- size: function
- cause: diagram order is used as cue order for blend members
- confidence: sure

## An unbudgeted span with a custom fit can overlap while the graph shows a strict queue
- where: apps/playground/src/blits/timing.ts:143 (timingOf)
- scenario: Create a queue span without a duration and give it a custom fit returning the supplied plan with share set to 0.5. Enable overlap on its second child → blits runs the fit with the unbounded budget and starts the second child halfway through the first, while the graph draws a strict "then" edge from the first child's out.
- evidence: read
- severity: low
- size: line
- cause: overlap is assumed to require an explicit duration
- confidence: sure

## Files read
apps/playground/src/blits/anchor.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/writes.ts
<!-- done: 10 findings, files read: 5 -->
