## A mix can omit the host that its patches are typed to receive
- where: src/types/mix.ts:42 (MixOptions.host)
- scenario: A caller constructs `mix<Particle, Pose, { speed: number }>(kit)` and cues a patch that reads `setting.host.speed` in `at`, without declaring `reads`. Both calls typecheck. The first live probe hands the patch an undefined host and the property access throws. A mix exposing a definite host type should require that host at construction.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/engine/mix/mixer.ts, src/lean.ts
- size: design
- cause: optional constructor input backs a definite callback property
- confidence: sure

## Prepared history can expire while mix time stands still
- where: src/types/transport.ts:73 (Transport.prepare)
- scenario: With a 30 ms history store, pause the clock at 150 ms, prepare a paged frame at 0, then keep syncing and announcing marks through 40 ms of host time before seeking to 0. Paging can discard the prepared copy, so the seek throws HistoryMiss even though no mix time elapsed. The prepare contract should state that host time can age the copy out while paused.
- evidence: read
- severity: medium
- size: line
- cause: expiry documentation omits host time
- confidence: sure

## Transport.rate hides the bare clock's reverse playback contract
- where: src/types/transport.ts:54 (Transport.rate)
- scenario: A host uses a transport with no history or mixes as a scrub clock. The reference to Mix.rate says negative rates require history with a tape, yet setting the bare transport's rate to -1 succeeds and sync runs it backward. If the host then attaches its first mix while the clock is still reversing, construction throws. Document the exception and the join restriction together so a host can use the bare clock and turn it forward before attaching a mix.
- evidence: read
- severity: low
- size: line
- cause: transport rate documentation inherits the mix-only contract
- confidence: sure

## Files read

src/types/mix.ts
src/types/transport.ts
<!-- done: 3 findings, files read: 2 -->
