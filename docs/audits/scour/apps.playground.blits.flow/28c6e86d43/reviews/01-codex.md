## Both sends a boxed group's weight to a port the box does not have
- where: apps/playground/src/blits/both.ts:54 (bothOf)
- scenario: Open the owner fade preset in Both → the amount level is redirected from the group's weight step to the band box, but the edge still names the deleted step's amount port. The diagram falls back to a facing port, so the edge can attach at a side timing port instead of the box's top weight input.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: retained destination port after replacing endpoint
- confidence: sure


## A level named by a template literal disappears from its fold
- where: apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)
- scenario: Set a scale voice's weight to level(`amount`) with an existing amount level → playback reads amount just as it does with level("amount"), but the graph shows a generic expression and leaves the amount level disconnected. The scale fold therefore omits the level that controls it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: static level recognition accepts only string literal AST nodes
- confidence: sure

## A signal built with input cannot be reused from a stagger in Both
- where: apps/playground/src/blits/flowSignals.ts:64 (OPS)
- scenario: Set stagger to `input(s => s.index * 30)` → the compiler binds input and gets a valid signal, but Both shows it as a generic stagger expression with no source port. The same reusable signal could be wired to another voice's weight if the builder recognized the input call.
- evidence: read
- severity: low
- fix:
- size: line
- cause: input missing from recognized signal constructors
- confidence: sure

## Signal labels erase spread options
- where: apps/playground/src/blits/flowSignals.ts:93 (argText)
- scenario: Use `gate(level("amount"), {...{on: 0.8, off: 0.2}})` as a weight → playback uses the 0.8 and 0.2 switching points, but the signal is labeled `gate( )`. The object formatter treats a SpreadElement as a key/value property and emits a blank.
- evidence: read
- severity: low
- fix:
- size: function
- cause: object argument formatter drops spread elements
- confidence: sure

## Imported names and IDs can collide and silently drop a flow edge
- where: apps/playground/src/blits/flowSignals.ts:123 (Builder.edge)
- scenario: Import one voice with id `c` reading level `a->step:voice:b` for its weight and another with id `b->step:voice:c` reading level `a`. Both inputs produce the key `level:a->step:voice:b->step:voice:c:weight`, so whichever is visited second loses its edge. Both's independent rekeying has the same delimiter ambiguity for edges redirected to boxes.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/both.ts
- size: function
- cause: edge IDs concatenate unescaped user-provided endpoints
- confidence: sure

## An explicit zero fade-in is hidden even when it changes rise behavior
- where: apps/playground/src/blits/params.ts:77 (clockParams)
- scenario: Set fade out to 400 ms and enter 0 explicitly for fade in → a rise without an override is immediate, whereas clearing fade in makes it use 400 ms. The diagram shows the same parameters for both settings.
- evidence: read
- severity: low
- fix:
- size: line
- cause: truthiness check conflates explicit zero and unset
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 6 findings, files read: 4 -->
