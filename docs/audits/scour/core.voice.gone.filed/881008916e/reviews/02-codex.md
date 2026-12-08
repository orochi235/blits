## Sweeping a group can leave its subject's gone voices out of ID order
- where: src/engine/voice/gone/filed.ts:259 (Filed.under)
- scenario: For the same subject, let narrow voice 3 leave first, a 1,024-subject voice leave next, and narrow voice 1 leave last. The group splits the raw list into separately sorted runs. When history expires the wide voice and the sweep removes its group, the raw list is [3, 1]. Filed.get returns that order, and Mix.drop visits the gone voices in that order instead of [1, 3].
- evidence: read
- severity: medium
- fix:
- size: function
- cause: insertion stops at group entries
- confidence: sure

## Seeking to an empty gone list can pin the discarded voices indefinitely
- where: src/engine/voice/gone/gone.ts:55 (goneIndex)
- scenario: Use a tape-backed mix, let a wave of voices retire, and sync to populate the gone index. Seek back before their cues, branch, and keep syncing without retiring another voice or dropping a subject. The seek replaces mix.gone with an empty array. The expiration caller skips empty arrays, so the old GoneIndex.of, general entries, and live named groups keep the discarded voices and their records. The sweep only processes groups explicitly marked dead.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: replacement invalidation only runs on a later lookup
- confidence: sure

## An expired retirement-order outlier can keep every sync scanning nearly the entire history window
- where: src/engine/voice/gone/gone.ts:128 (expireGone)
- scenario: With a 10-second history, cue a long-running voice and then a short voice that retires about nine seconds before it. Seek to a frame where both are gone. The seek rebuilds the gone list in ID order, putting the late retirement first and recording the nine-second gap in slack. After both expire, keep cueing short voices at a regular cadence. Even with only chronological retirements remaining, each sync walks about nine seconds of those voices beyond the history cutoff, indefinitely.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: slack and latest survive expiration of all contributing voices
- confidence: sure

## Wide subject lists containing NaN never share their filing group
- where: src/engine/voice/gone/filed.ts:303 (equal)
- scenario: Repeatedly cue voices over the same 1,024 numeric subject keys including NaN, with those voices alive together. Named membership and the subject store both support NaN as one key. Independently built lists compare unequal at that key, though, so each cue creates and registers its own group under all 1,024 subjects. Equivalent lists of ordinary numeric keys share one group.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality disagrees with subject-key equality
- confidence: sure

## Rounding at the expiration cutoff can hide an expired voice
- where: src/engine/voice/gone/gone.ts:132 (expireGone)
- scenario: After seeking, let the ID-ordered gone list have retirement times [1000, 0.1]. With reach computed as 1000 - 999.9, reach is slightly above 0.1, so the second voice qualifies for expiration. Slack rounds to 999.9 and reach + slack rounds to 1000. The scan stops at the first entry and misses the qualified voice until the cutoff advances.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rounded cutoff equality terminates the scan
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 5 findings, files read: 2 -->
