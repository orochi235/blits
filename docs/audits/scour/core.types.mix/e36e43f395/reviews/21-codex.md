## Arc fade documentation tells callers an exit is skipped even while it is blending in
- where: src/types/arc.ts:70 (ArcSpec.exit)
- scenario: With a 100 ms blend and an exit scheduled at 300 ms, fade at 260 ms while the exit is already blending in, as in test/engine/marks/arc-leaving.test.ts. The exit still starts at 300 ms and contributes to the fading pose, while the arc's out mark moves to 260 ms. The public descriptions say the fade skips an exit before it begins, that an exit that contributes during the fade keeps its out boundary, or that fade takes the arc out with no exit. A caller choosing when to fade or timing cleanup from those descriptions gets the wrong result.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: function
- cause: documentation conflates the start of the blend with the exit's scheduled start and the arc's out mark
- confidence: sure

## Mix.grid promises a held write survives replay even when the recorded transport grid wins
- where: src/types/mix.ts:376 (Mix.grid)
- scenario: Record a shared transport grid of 40 ms, seek back to before it was set, and write a 20 ms grid on the mix. The mix reads 20 during replay but returns to 40 when the recorded future ends, as test/engine/time/grid.test.ts verifies. The property documentation promises the 20 ms write becomes the mix's own and is taped. src/types/mix.ts:508 also describes host calls after a seek back as branching without identifying grid writes as an exception.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay documentation omits the grid conflict rule and the grid write exception to branching
- confidence: sure

## An arc part accepts a paging descriptor that cannot page the part
- where: src/types/arc.ts:32 (ArcFields)
- scenario: Reuse a voice spec with a history descriptor such as `as: { kind: 'ramp', data: null }` from test/engine/history/paging.test.ts as an arc's enter part. The arc type accepts the descriptor and cue validates it, but the part is owned and pageable in src/engine/voice/gone/revive.ts excludes every owned voice, so the descriptor can never serve its purpose. The arc part type should exclude the field, as BlendSpec already does for another always-resident voice.
- evidence: read
- severity: low
- fix:
- size: line
- cause: arc part inherits a standalone voice's paging option
- confidence: sure

## MixOptions permits two mutually exclusive history sources in the same typed configuration
- where: src/types/mix.ts:95 (MixOptions.history)
- scenario: A host adds `transport: t` to its standalone mix configuration and leaves `history: { ms: 10000 }` in place. The object satisfies MixOptions and the public mix signature, but construction always throws. Model standalone and transport-backed options as alternatives so migration catches the incompatible source in the configuration.
- evidence: read
- severity: low
- fix:
- size: design
- cause: history and transport are independently optional
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 4 findings, files read: 2 -->
