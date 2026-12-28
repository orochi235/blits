## The census marks the outstanding-projection registry as disposable between calls
- where: src/engine/history/census.ts:487 (transportFields)
- scenario: Make a public projection, leave a subject unread, then drop that subject without syncing or cueing in between. The drop consults the registry saved by the earlier project call to settle the projection before deleting the subject's state. Clearing this field between calls as the census permits skips settlement and can change the projection's later answer.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cross-call registry labeled scratch
- confidence: sure

## The census says stopped-clock membership and storage eligibility are blank in copies that share both
- where: src/engine/history/census.ts:448 (transportFields)
- scenario: Project a mix after removing it from a shared transport. The dropped mix's stopped clock has a non-null heard set, and it can also have a stored set when paging is enabled. Project assigns both references to the copy and ahead restaging carries them forward. The census instead expects both fields to match a new transport's null values.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stopped-clock projection path omitted from copy rules
- confidence: sure

## The census treats a voice's first use of setting.keep as state that should survive a rewind
- where: src/engine/history/census.ts:110 (voiceFields)
- scenario: The existing failing test in test/engine/history/seek/seek.test.ts seeks a fading voice's handle at 100 ms, lets its patch begin calling setting.keep after 250 ms of elapsed time, and then seeks the mix back to 150 ms. The later keeping flag survives as the census's host rule says it should. The next probe computes fade-in gain from the handle seek's rebuild time instead of matching the gain from the original frame. The flag needs to reflect when keeping began and come back on during replay across that point. This is also tracked in docs/TODO.md.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/voice/voice.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts, test/engine/history/seek/seek.test.ts
- size: design
- cause: first use of retained state has no rewindable boundary
- confidence: sure

## Files read
src/engine/history/census.ts

<!-- done: 3 findings, files read: 1 -->
