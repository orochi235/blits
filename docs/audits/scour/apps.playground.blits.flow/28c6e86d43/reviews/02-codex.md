## Boxing a group can erase its fault indicator
- where: apps/playground/src/blits/both.ts:25 (bothOf)
- scenario: Merge the owner fade preset’s flow with `band` in its fault set and the composition’s plain timing diagram → the flow’s red group node disappears and the resulting box has no fault flag. The box should retain the signal-side fault just as a merged unboxed group does.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: box merge copies parameters and detail but drops the flow fault flag
- confidence: sure

## Distinct owner edges can share an ID and one disappears
- where: apps/playground/src/blits/flowSignals.ts:123 (Builder.edge)
- scenario: Import groups with IDs `a` and `a->voice:b`, owning voices with IDs `b->voice:c` and `c` respectively → both ownership edges serialize to `group:a->voice:b->voice:c`. The second is silently skipped and its voice loses its group in the signal flow and channel fold. The loader accepts these distinct nonempty IDs.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: unescaped delimiter in composite edge ID
- confidence: sure

## Static template literals hide level dependencies
- where: apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)
- scenario: Set a weight to ``slew(level(`hover`), { riseMs: 150 })`` with a defined hover level → playback reads the level, but Signal Flow shows the call as text inside the slew node and omits the level-to-slew edge. The dependency should be identical to the one for a quoted string.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: static level detection accepts only Literal nodes
- confidence: sure

## Signal labels erase spread options
- where: apps/playground/src/blits/flowSignals.ts:93 (argText)
- scenario: Set a weight to `lag(level('hover'), { ...{ riseMs: 150 } })` → the signal uses a 150 ms rise time, but the diagram shows `lag( )`, just as if no options had been supplied. The node should retain a representation of the spread.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: object argument formatter assumes every entry has a key and value
- confidence: sure

## Patch expressions do not contribute their signal dependencies to the flow
- where: apps/playground/src/blits/flow.ts:86 (flowOf)
- scenario: Set a function patch’s `at` to `(phase, s, set) => ({ glow: level('amount')(s, set) })` and declare `glow` in its writes → playback reads `amount`, but the diagram shows it disconnected and the `glow` fold leaves it out. The dependency should feed the patch and appear among the channel’s ancestors.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/flowSignals.ts
- size: design
- cause: dependency extraction runs only for stagger, target, and weight
- confidence: sure

## Custom span fits all display the same value
- where: apps/playground/src/blits/params.ts:106 (fitText)
- scenario: Change a span’s custom fit from `(span, kids, plan) => plan` to `(span, kids, plan) => ({ ...plan, share: 0.75 })` → the group’s `fit` parameter still reads `code`, so the diagram cannot show which fit it is using. The row should show a preview of the authored code, as motion expression parameters do.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: formatter drops the body of a code fit step
- confidence: sure

## A rejected weight expression can be wired onto a working voice
- where: apps/playground/src/blits/flowSignals.ts:212 (Builder.field)
- scenario: Give one voice a weight expression with source `0.5` instead of a function → the compiler rejects it, but its parsed expression still receives a signal output in Both. Dragging it to a working voice’s weight passes the composition shape check and replaces the working weight with the same rejected expression. A weight source already known to have failed compilation should be unavailable for wiring.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: wireability is based on parse success alone
- confidence: sure

## Files read

apps/playground/src/blits/both.ts  
apps/playground/src/blits/flow.ts  
apps/playground/src/blits/flowSignals.ts  
apps/playground/src/blits/params.ts

<!-- done: 7 findings, files read: 4 -->
