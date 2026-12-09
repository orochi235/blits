## Historical host reads lose shared references between declared fields
- where: src/engine/history/history.ts:290 (recordHost)
- scenario: Supply a host whose declared reads `left` and `right` both refer to the same plain object, and have the patch test `host.left === host.right`. The live patch sees true. A historical read receives two independent clones and sees false. If the host later replaces one field with a distinct but equal object, the log also misses that change in identity.
- evidence: read
- severity: medium
- size: function
- cause: cloning fields separately before comparing and storing the host snapshot
- confidence: sure

## Trimming a paused control log can change what the earliest retained frame shows
- where: src/engine/history/history.ts:130 (prunePaused)
- scenario: Pause a mix with history at rate zero. On each advancing host frame, probe the same voice and then change its handle's weight. Once the older frames expire in a batch, let the next weight change prune the log. The code retains the new oldest frame's own post-probe controls and deletes the preceding control value that its probe used. A strict projection of the still-retained frame skips its post-probe entry and falls back to a pre-pause or initial value.
- evidence: read
- severity: medium
- size: function
- cause: pruning uses the first retained frame's inclusive sequence boundary for a strict frame read
- confidence: sure

## A valid keyOf callback cannot page boolean subjects
- where: src/engine/history/paging.ts:68 (Keys.key)
- scenario: Use a stored mix with boolean subjects and provide `keyOf: flag => flag ? 'enabled' : 'disabled'`. Both the subject type and the callback type are accepted, but recording a subject throws the error asking for `keyOf` without calling the supplied callback.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: design
- cause: the subject type and the paging key contract allow different domains
- confidence: sure

## A store can satisfy its load contract and still omit the controls a paged frame showed
- where: src/engine/history/paging.ts:130 (pageValue)
- scenario: Set a voice's weight to 0.25 in one frame. In the next frame, probe at 0.25 and then set the weight to 0.75. After both control records are paged, prepare the second frame's time using a store that returns exactly the documented latest record at or before the time and every newer record per stream key. The second frame's page contains only the late 0.75 and the store may omit 0.25. A strict projection excludes the late change and cannot reconstruct the weight the frame showed.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/types/history.ts
- size: design
- cause: the per-stream seed contract does not guarantee a predecessor for a strict cut at a late-only control record
- confidence: sure

## A failed page write discards host, input, and band history
- where: src/engine/history/history.ts:115 (older)
- scenario: With an input-recording store, vary a declared host field over several frames, then make the store throw on the next host page and recover on the following call. The expired snapshots were spliced out before the store accepted them, so a retry never delivers those snapshots and a later prepared read can get the wrong host value. Input and band logs call the same helper before writing.
- evidence: read
- severity: medium
- size: function
- cause: the log is truncated before the synchronous store write succeeds
- confidence: sure

## Touching host data after a probe overwrites the frame's first host snapshot
- where: src/engine/history/history.ts:293 (recordHost)
- scenario: Enable history inputs and probe a patch that reads `host.level` when its value is 1. Change the value to 2, call `mix.touch(subject)`, and probe again before the next sync. After advancing, project the saved frame number. The strict historical read uses 2 because the second probe overwrote the only snapshot for the frame, although the first probe showed 1.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: same-frame host changes overwrite the first-read snapshot
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 6 findings, files read: 5 -->
