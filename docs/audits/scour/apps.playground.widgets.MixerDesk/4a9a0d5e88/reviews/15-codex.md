## Nested groups are drawn above their enclosing groups
- where: apps/playground/src/widgets/MixerDesk/layout.ts:53 (layoutOf)
- scenario: Open the Lit story with “everything” at depth 0 and its “crossfade pair” at depth 1. The enclosing bracket is at y=22 and the inner bracket is at y=40, so the inner bracket wraps the outer one visually. The enclosing bracket should sit farther above the strips, as described in the playground README.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: row coordinate increases with nesting depth
- confidence: sure

## Faulted strips and groups lose their fault status in the accessible control
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:86 (MixerDesk)
- scenario: Tab to the faulted “broken” strip in the Lit story with a screen reader. The button exposes “voice broken” and its selection state, while the compile fault is conveyed only through the separate red text and dashed line. A faulted group has the same issue at the bracket button. The focused control should expose the fault alongside its name.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fault flag reaches visual styling only
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 2 findings, files read: 6 -->
