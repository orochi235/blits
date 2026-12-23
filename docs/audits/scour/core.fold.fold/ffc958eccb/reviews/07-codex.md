## Rest detection equates different indexed representations
- where: src/engine/fold/rest-equality.ts:31 (near)
- scenario: A custom channel accepts a number array or a Uint8Array, with a plain array rest of [0] and a merge that returns its incoming value. A patch contributes new Uint8Array([0]). The pose contains a typed array while atRest reports true because near compares only the elements. The value differs in representation and exposes a buffer and byte length the rest does not have.
- evidence: read
- severity: low
- size: line
- cause: missing indexed kind comparison
- confidence: sure

## A replacement pose can expose the patch's plain-object value for mutation
- where: src/engine/fold/fold.ts:212 (apply)
- scenario: Use last<{ text: string }>() for an optional label and let a patch repeatedly return the same label record. A host edits the returned pose's label.text while preparing a display label. The first contribution uses first(), which returns the same record, so the edit changes the patch's source value and later probes. The patch-library guide promises plain-object pose values are copied. Standalone fold already copies the same label through copy() at src/engine/fold/stack.ts:49.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/mix/debug/clone.ts
- size: function
- cause: array-only copy for replacement values
- confidence: sure

## The array merge shortcut writes into a frozen custom copy
- where: src/engine/fold/fold.ts:122 (merged)
- scenario: A custom immutable tuple channel uses a copy callback that returns Object.freeze([...v]), with readonly number[] as its value type. Its scale makes a weighted tuple and its pure merge selects that incoming tuple. The first contribution reaches the equal-length primitive array shortcut, which assigns into the frozen copy of the rest and throws. Adopting an owned copy of the selected tuple would publish the merge result.
- evidence: read
- severity: medium
- size: line
- cause: array reuse assumes writable accumulator
- confidence: sure

## Rest-less channels silently accept a scale function that cannot run
- where: src/engine/fold/blank.ts:41 (checkFold)
- scenario: A caller builds a rest-less number channel with merge and lerp, and supplies scale to attenuate each contribution. Channel<number> accepts this combination and validation accepts the kit. At weight 0.5 the engine supplies the full number to merge, bypassing scale. Channel.scale is documented as absent for rest-less channels, so this combination should be excluded from the accepted channel shape.
- evidence: read
- severity: low
- fix: src/types/channel.ts, src/engine/fold/blank.ts
- size: design
- cause: independent rest and scale fields
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/step-sends.ts
src/engine/fold/typed-bounds.ts

<!-- done: 4 findings, files read: 6 -->
