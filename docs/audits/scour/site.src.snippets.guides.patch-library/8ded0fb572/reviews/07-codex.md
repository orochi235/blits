## Moving the drawing surface leaves the glow centered on an old pointer position
- where: site/src/snippets/guides/patch-library/app.ts:29 (mountLamps)
- scenario: Move the mouse over a lamp, then scroll the page with the wheel so the surface moves while the mouse stays inside it. The animation keeps using the surface-relative coordinates from the last pointer move, so the proximity glow stays at the old lamp even though a different lamp is now under the pointer.
- evidence: read
- severity: medium
- size: function
- cause: pointer coordinates converted only on pointermove
- confidence: sure

## One pointer leaving clears the glow for another pointer still over the surface
- where: site/src/snippets/guides/patch-library/app.ts:33 (mountLamps)
- scenario: Leave the mouse hovering over a lamp on a touchscreen laptop, then touch and release the surface with a finger. The touch pointer's pointerleave clears the shared position even though the mouse still hovers over the lamp. The mouse's proximity glow stays off until it moves again.
- evidence: read
- severity: low
- size: function
- cause: unconditional pointer reset without tracking pointer identity
- confidence: sure

## Files read

site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts

<!-- done: 2 findings, files read: 3 -->
