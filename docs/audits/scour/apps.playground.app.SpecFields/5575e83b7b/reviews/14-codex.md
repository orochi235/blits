## The anchor clear button discards the draft even when clearing is refused
- where: apps/playground/src/app/AnchorRow.tsx:89 (AnchorRow)
- scenario: Give a repeating voice an explicit end and cue another voice after that end. Clearing the first voice's placement would remove the end the second voice waits on, so the edit is refused. Deleting the JSON text and committing explains the refusal, but clicking clear remains enabled, attempts the same edit, and remounts the editor even though the anchor was retained.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clear bypasses the row's refusal check
- confidence: sure

## A span's sole child gets an anchor example that cannot resolve
- where: apps/playground/src/app/AnchorRow.tsx:41 (AnchorRow)
- scenario: Select the sole voice inside a span with no siblings. All presets are disabled, so the field offers an out anchor waiting for intro. An unqualified query inside the span looks among siblings and cannot hear a host announcement, so the advertised example has no possible answer in this scope. The field should offer an example that can place this child, such as a numeric out.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fallback uses a named target without a reachable target
- confidence: sure

## Fit readout cells can wrap ordinary millisecond values
- where: apps/playground/src/app/Group.module.css:125 (.result)
- scenario: Open a span with a 12,000 ms budget in a narrow panel where the fit grid gives each column about 9ch. The readout renders a 10-character numeric string including the unit, so it can break across lines and change the row height as a value changes. The intended fixed-width readout should keep each value together and wrap the cells instead.
- evidence: read
- severity: low
- fix:
- size: line
- cause: grid minimum is narrower than the formatted value
- confidence: likely

## The freeze selector lets users store a setting a motion voice ignores
- where: apps/playground/src/app/SpecFields.tsx:178 (FreezeRow)
- scenario: Select a spring voice in the playground and choose before in the freeze selector. The panel saves and displays before, but blits ignores the freeze option on motion patches, so the voice does not show its pending frame as an ordinary voice would. The selector should identify that freeze has no effect for this patch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: shared freeze selector does not check the patch kind
- confidence: sure

## Files read

apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 4 findings, files read: 7 -->
