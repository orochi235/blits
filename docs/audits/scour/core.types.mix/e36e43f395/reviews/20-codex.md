## Arc documentation says fading always skips the exit
- where: src/types/mix.ts:312 (Mix.arc)
- scenario: Start fading an arc after it has begun blending into its exit. The exit continues to contribute and can finish before the fade, as exercised by the “keeps an exit it began to blend in” test in test/engine/marks/arc-leaving.test.ts. The method description promises that fading takes the arc out with no exit.
- evidence: read
- severity: medium
- fix: src/types/arc.ts
- size: line
- cause: unconditional fade description omits the exit blend boundary
- confidence: sure

## The release contract omits what happens on a reversing arc
- where: src/types/arc.ts:97 (ArcHandle.release)
- scenario: Release an open arc with an exit after reversing the handle during the hold. The engine keeps playing toward the start and never plays the exit, as tested in test/engine/marks/arc-leaving.test.ts. The method promises an exit after half the blend and gives exceptions that do not cover this call.
- evidence: read
- severity: low
- fix:
- size: line
- cause: release description only covers forward playback
- confidence: sure

## An arc's out mark can precede its exit boundary while the exit still plays
- where: src/types/arc.ts:70 (ArcSpec.exit)
- scenario: Cue an enter of 100 ms, hold for 200 ms, and use a 100 ms blend into a 100 ms exit. Set a 1,000 ms fade to start at 260 ms. The exit keeps playing and its own start mark is 300 ms, but the arc's out is 260 ms and its coast is absent. The “keeps an exit it began to blend in” test in test/engine/marks/arc-leaving.test.ts asserts these times. The exit field promises that an exit already showing keeps its out boundary, and Mix.arc presents coast and out as one time.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: arc mark descriptions omit fades begun during the incoming exit blend
- confidence: sure

## Seek documentation gives the wrong branching rule for grid writes
- where: src/types/mix.ts:508 (Mix.seek)
- scenario: Record calls through 600 ms, seek to 200 ms, then write mix.grid while recorded calls lie ahead. The grid write overrides replayed grid settings and the recorded calls remain ahead. The seek documentation says a host call branches and lists only rate and ramp as exceptions. The grid property's own documentation and src/engine/time/grid-set.ts describe the override.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: seek's list of tape branching exceptions omits grid writes
- confidence: sure

## Prepare documentation says the standalone method throws
- where: src/types/mix.ts:527 (Mix.prepare)
- scenario: A host with a standalone mix and paged history calls await mix.prepare(50) before seeking to the older time. The method loads its history, as exercised in test/engine/history/unpage-voice.test.ts. The unqualified sentence saying a call on the mix throws contradicts the standalone instruction. The restriction applies to mixes on a shared transport.
- evidence: read
- severity: low
- fix:
- size: line
- cause: throw condition loses its shared-transport qualifier
- confidence: sure

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 5 findings, files read: 2 -->
