## Pointer events fork the recorded future while the user scrubs
- where: site/src/snippets/guides/patch-library/app.ts:31 (mountLamps)
- scenario: Record several pointer moves, then use the debug panel to seek back before them. Move the cursor over the lamp surface, or leave the surface while it still owns a hover. Both handlers call `touch()` while the tape is behind its latest entry, so looking around during a scrub forks the tape and a forward seek no longer follows the recorded pointer sequence on the current branch. The snippet already suppresses blur settling in this state to preserve forward playback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live hover writes bypass the recorded-future guard
- confidence: sure

## Moving the surface leaves the glow centered on stale pointer coordinates
- where: site/src/snippets/guides/patch-library/app.ts:29 (mountLamps)
- scenario: Hover near a lamp in a tall drawing surface, then scroll with the cursor stationary so the surface shifts under the cursor while the cursor stays inside it. The handler has stored coordinates relative to the old rectangle, and the frame loop keeps probing those coordinates until the next pointer move. The lamp should brighten or dim based on the cursor's distance from its current position.
- evidence: read
- severity: low
- fix:
- size: function
- cause: surface-relative pointer coordinates are only measured on pointermove
- confidence: sure

## Files read

site/src/snippets/guides/patch-library/app.ts
site/src/snippets/guides/patch-library/check.ts
site/src/snippets/guides/patch-library/glow.ts
<!-- done: 2 findings, files read: 3 -->
