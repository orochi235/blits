## A child forgotten during its owner's pause loses the actual time of its end
- where: src/engine/voice/gone/departed.ts:113 (DepartedIndex.add)
- scenario: Use the existing departure-during-pause setup with a child starting at 80, ending at 90 and an owner paused at 100 until mix time 300. Ask for a sibling's start 300 ms after the child's end once the owner resumes at rate 1. markOf returns the recorded end at mix time 90, but onClock reads the owner's current paused clock at 90 and saves owner time 100. The follower starts at mix time 600 instead of 590. The existing test for the child's start passes because start alone bypasses this conversion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: past marks are converted with the current clock instead of the clock that dated them
- confidence: sure

## Paged history keeps one in-memory departure for every expired cue
- where: src/engine/voice/gone/departed.ts:217 (DepartedIndex.put)
- scenario: Use the store-backed departure test's revivable source, repeatedly cueing the same short animation with the same name and channels. As each voice expires, departureReach returns -Infinity. Every departure qualifies for ahead and pass can never remove it. The store pages out all original voices, yet memory and the time to resolve a named anchor grow with every cue in the session. A past next lookup needs access to the historical marks, which should be pageable with a bounded memory index.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/history/unpage-voice.ts
- size: design
- cause: unbounded store reach is used as the in-memory retention threshold
- confidence: sure

## A departed layered show cue loses marks defined on its layers
- where: src/engine/voice/gone/departed.ts:115 (DepartedIndex.add)
- scenario: Play a show with a kind returning two layers, one with a custom hit mark. Name the cue and keep the show owner live with another layer or cue. A sibling's anchor can resolve the named cue's hit while the boundary voice is retained, because markOf delegates to the real layers. After the boundary departs, the same query has no hit, because playKind gives the boundary no spec.marks and the departure snapshots only that field's names. Forgetting the boundary should preserve the delegated mark.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: custom mark enumeration ignores delegated layer marks
- confidence: sure

## Another transport can expire a motion release that its own mix can still seek to
- where: src/engine/voice/gone/lives.ts:128 (expireReleased)
- scenario: Play a spring patch on mix A with in-memory tape history, retarget and probe a subject, then drop it. Cue the same patch with the same channel arithmetic on mix B on a separate transport with history. Advance B beyond its history window while leaving A at the drop. B's sync calls expireReleased on the shared patch with B's reach and frames, which discards A's saved run. Seeking A back before the drop should recover the retargeted run, but it can only start a fresh one.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: release expiry compares records from different transports against one clock and frame window
- confidence: sure

## Retrying a failed stretch page duplicates the stretches in the next stored record
- where: src/engine/voice/gone/lives.ts:518 (prune)
- scenario: Schedule multiple retargets in one frame, as in the same-frame paging tests, so the first expired stretch shares a page key with a stretch still in memory. Have the store throw on that page and probe again. prune already cached the failed batch in paged but left its stretches in older, so the retry appends the very same stretches to the cached batch. Each failed retry adds another copy and a successful retry writes all of them. The retained page should only be committed after the store accepts it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: paging accumulator committed before the fallible write
- confidence: sure

## A pending voice's next anchor misses a departed mark after its explicitly backdated start
- where: src/engine/voice/gone/departed.ts:225 (DepartedIndex.pass)
- scenario: Use the past-start test in departed.test.ts with ordinary in-memory history of 5 ms. Three sources end at 10, 20 and 30, and the mix syncs to 50. Cue a follower starting at 15 with an out anchor asking for the next source end. The resolver uses the pending follower's start, so the answer should be 20, as it is with a store or enough history. pass prunes the middle departure and advances the separate nextFrom cutoff past all three ends, so the follower loses its out anchor.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: departure cutoff can exceed the anchor resolver's lower bound
- confidence: sure

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/release.ts

<!-- done: 6 findings, files read: 3 -->
