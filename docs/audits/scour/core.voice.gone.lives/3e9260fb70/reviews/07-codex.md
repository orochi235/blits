## Departures lose eligible next marks for backdated anchors
- where: src/engine/voice/gone/departed.ts:225 (DepartedIndex.pass)
- scenario: Run the three same-name 10 ms sources from the paged-history test in test/engine/voice/gone/departed.test.ts with the same short history and without a store. After the mix reaches 50, cue the same follower starting at 15. The pending follower's out anchor asks for the next source end from its own start, which is 20. The departed index discards the middle source and the resolver rejects even retained marks below nextFrom. The same placement with the sources still in the gone list resolves to 20.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: departure cutoff ignores the anchor's lookup origin
- confidence: sure

## A child that expires during an owner pause has its past end moved to the pause
- where: src/engine/voice/gone/departed.ts:282 (onClock)
- scenario: Give a short child a name under an owner that a longer sibling keeps alive. Let the short child end at 50, pause the owner at 100, and keep syncing until the short child expires from history, as in the existing owner-pause start test. The gone child's end is 50. On departure, converting 50 through the owner's current zero-rate clock yields the owner's reading at 100. A top-level follower querying the child's end by explicit score now gets 100 instead of 50 and places 50 ms late.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: past marks inverted through current controls
- confidence: sure

## A departed child's start loses the time floor that held it back
- where: src/engine/voice/gone/departed.ts:71 (departedMark)
- scenario: Pause an owner at mix time 100. Start a child from an external score mark at 150 while its owner's clock stays paused. Placement keeps 150 as startFloor because the same owner time was already reached at 100. Explicitly fade the child out while the owner stays paused and a sibling keeps it alive. A top-level follower reading the child's start by explicit score gets 100 after departure instead of 150, because the index stores only the child-local start and never applies startFloor.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: loss of the mix-time floor on departure
- confidence: likely

## Dropping a GPU-prepared subject erases its recorded first pose
- where: src/engine/voice/gone/lives.ts:88 (release)
- scenario: With history enabled, register and prepare a subject in the motion mirror before the CPU numbers it. As in test/values/motion/gpu-mirror.test.ts, let the spring's from callback read the subject's id, initially 0. After the mirror shows that first pose, change the id to 9, drop the subject, and seek to a recorded frame before the drop. Release deletes the cached first run, then saves nothing because the subject has neither a motion slot nor a loan. The next probe or mirror preparation can initialize from 9 instead of restoring the first run that supplied 0.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: unnumbered runs excluded from release history
- confidence: sure

## A named multilayer show cue loses inherited custom marks when it departs
- where: src/engine/voice/gone/departed.ts:115 (DepartedIndex.add)
- scenario: Use the layered intro with a beat mark from test/values/motion/show.test.ts and keep its show owner alive with a longer cue. After the intro and its boundary voice leave a mix without history, cue another child under the returned show handle with start anchored to intro's beat plus an offset. The boundary voice answered beat from its first layer while known, but its own spec has no marks, so its departure has no beat entry and the new child cannot start. Keeping the completed boundary and its layers in history still answers the anchor.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: snapshot enumerates declared marks only
- confidence: sure

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/release.ts

<!-- done: 5 findings, files read: 3 -->
