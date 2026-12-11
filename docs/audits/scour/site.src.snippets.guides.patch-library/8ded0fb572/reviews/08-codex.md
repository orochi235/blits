## Moving the drawing surface leaves the proximity glow at the old position
- where: site/src/snippets/guides/patch-library/app.ts:29 (mountLamps)
- scenario: While the pointer is directly over a lamp, scroll the page with the wheel so that the surface moves 100 CSS pixels and the stationary pointer remains inside it. The frame callback still probes with the same surface-relative pointer, keeping the proximity contribution at 1 when it should fall to 0.5. The site demo already retains client coordinates and remeasures on layout changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: surface-relative coordinates are computed only on pointer movement
- confidence: sure

## A second pointer leaving the surface clears the first pointer's glow
- where: site/src/snippets/guides/patch-library/app.ts:33 (mountLamps)
- scenario: On a touchscreen, move two fingers over the surface, then move the first finger over a lamp and lift the second finger. The second finger's pointerleave clears the position last supplied by the first finger, so the lamp loses proximity glow until the first finger moves again. The leave should only clear the pointer whose position the host is using.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the pointer position has no pointer ID
- confidence: sure

## Touching a lamp without dragging never starts the proximity glow
- where: site/src/snippets/guides/patch-library/app.ts:37 (mountLamps)
- scenario: On a touchscreen, press and hold directly over a lamp without moving the contact. The pointerdown supplies the correct coordinates, but the only listener that sets them is pointermove. The pulse keeps playing with zero proximity contribution until the user drags, even though the pointer is already on the lamp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pointer activation is only handled on movement
- confidence: sure

## The published mounting example imports an unpublished site helper
- where: site/src/snippets/guides/patch-library/app.ts:3 (mountLamps)
- scenario: Follow the guide's instruction to call mountLamps in a host application by copying the two displayed source files and installing the named packages. The app fails module resolution because ../../../live/loop exists only in the docs site's source tree, and the guide provides no implementation or importable module for frameTime, hasFuture, and loop.
- evidence: read
- severity: medium
- fix: site/src/pages/guides/patch-library.mdx
- size: function
- cause: the displayed host example depends on a site-private relative import
- confidence: sure

## Vitest does not discover the guide's patch assertions
- where: site/src/snippets/guides/patch-library/check.ts:8 (patch tests)
- scenario: Run npm test after changing near's falloff so the pointer at (50, 0) no longer contributes 0.75. The assertion shown in the guide never executes because check.ts does not match the configured site/src/**/*.test.ts pattern and is only loaded as raw listing text. The normal suite should run the published assertions so regressions in the example fail the build.
- evidence: read
- severity: low
- fix: site/src/pages/guides/patch-library.mdx
- size: line
- cause: the test source filename does not match test discovery
- confidence: sure

## Files read
site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts
<!-- done: 5 findings, files read: 3 -->
