## The census treats pending projection settlements as disposable between calls
- where: src/engine/history/census.ts:487 (transportFields)
- scenario: Make a projection, then drop a subject before the next sync or cue, as in test/project-drop.test.ts. Clearing scratch fields between those calls, as the census directs, removes the only registry the drop consults. The drop then skips settling the projection's answer, and the host can read a different answer after the drop.
- evidence: read
- severity: medium
- fix: test/engine/history/census.test.ts
- size: line
- cause: cross-call registry classified as scratch
- confidence: sure

## The census says projections discard the stopped clock's announcement filters
- where: src/engine/history/census.ts:448 (transportFields)
- scenario: Drop a mix from a shared transport and probe it at its stopped time with a role selected. The role probe takes the projectStopped path, which gives its copy the same heard-slot set and, with paging, the same stored-mark set. The census specifies blank for both fields, so enforcing it on this path would reject the engine's shared references and allow a copy to lose the limits on which announcements its clock heard.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: stopped-clock snapshots classified as constructor defaults
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 2 findings, files read: 1 -->
