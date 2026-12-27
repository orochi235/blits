## A projection samples an obsolete host-pinned mark after a rate change
- where: src/engine/history/tape/ahead.ts:134 (nextEvent)
- scenario: Sync at 0, set the mix rate to 0.5, and probe a patch that increments a counter in setting.keep on each sample. Cue a second voice pinned to host time 100, then raise the rate to 2 before another sync and project to mix time 150. The pending voice now starts at mix time 200. nextEvent still picks the start calculated at the old rate and stages a read there. playTo repins the voice after that stop has already been selected. The counter advances twice instead of advancing only at the requested time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: event scan precedes repinning
- confidence: sure

## A projected mark and endpoint in one grid cell sample kept state twice
- where: src/engine/history/tape/ahead.ts:178 (playTo)
- scenario: Use a 100 ms grid and a patch that returns a counter incremented through setting.keep. Probe at 0, announce a mark at 125, and project to 150. The mark and endpoint both sample at 100, but playTo moves and samples two stages because their exact clock times differ. Live sync and probe at 125 and then 150 advance the counter only once because the second sync holds the grid cell's pose.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: exact clock movement used in place of per-mix sample advancement
- confidence: sure

## A live from-current voice takes its base at the projection endpoint instead of the first known stop
- where: src/engine/history/tape/ahead.ts:97 (carries)
- scenario: At sync time 0, cue a stateless ramp and an immediately live keys voice with from: 'current' on the same last() channel. Leave the subject unread, announce a mark at 100, then project a read at 200 while both voices are still playing. The keys voice takes the ramp's pose at 200 as its base. Reading at the known mark and then at 200 takes the ramp's pose at 100 and carries that base forward. The same keys voice counts as stateful if it was pending when the scan began.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: live unread bases omitted from carry detection
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->
