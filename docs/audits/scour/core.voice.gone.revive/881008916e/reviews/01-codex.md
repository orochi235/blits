## A departed child can lose a mark that becomes the next mark after its owner seeks
- where: src/engine/voice/gone/departed.ts:183 (DepartedIndex.put)
- scenario: Let several children with the same signature leave under an owner that keeps playing. An intermediate child's mark is already behind mix time when the child is indexed, so the bucket drops the child if its other marks are also interior. Seek the owner back to before those marks and cue a query for the next occurrence of that mark from between the first two. The discarded child can now have the first upcoming occurrence, but only the retained extrema can answer. The departure index promises to read those marks on the owner's current clock.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: evicting movable marks using their current mix times
- confidence: sure

## Distinct names and tags can collapse into one departure bucket
- where: src/engine/voice/gone/departed.ts:260 (keyOf)
- scenario: Cue otherwise identical voices with name and tags `("a", ["b\u0000c"])` on several voices and `("a\u0000b", ["c"])` on a middle voice. Both produce the same bucket key. Once all leave, the middle voice can lose all its places to the other signature. A query naming it then finds no departure even though it should. Joining tags with an unescaped separator also conflates a tag containing that separator with two separate tags.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unescaped delimiters in the signature key
- confidence: sure

## A live motion patch retains expired released runs until another known subject is dropped
- where: src/engine/voice/gone/lives.ts:63 (release)
- scenario: Use a long-lived motion voice with a short history window, probe a batch of subjects, drop them, and continue syncing and probing another subject. Every dropped subject and its run stays strongly held after the window passes. Dropping an unknown subject returns before cleanup, and with a store the expired runs are also never paged during that playback.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: release history expires only on another successful release or voice paging
- confidence: sure

## Paged stretches can be restored into the life before a same-frame drop
- where: src/engine/voice/gone/lives.ts:209 (restretch)
- scenario: Drop a motion subject, then start a fresh run and schedule a timed set for it before the next sync. After the set lands and the second run's starting stretch is paged, it is keyed by the set's frame, which is also the first release's frame. On loading history, the first released life consumes that frame's stretches and the active life excludes them. A read of the fresh run before its set can no longer recover its starting stretch.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame-only stretch partition across a same-frame release
- confidence: sure

## Release history grows without advancing mix time during a pause
- where: src/engine/voice/gone/lives.ts:68 (release)
- scenario: Pause the mix with `rate = 0` and keep syncing on host frames while repeatedly probing and dropping a motion subject. Each release has the same mix timestamp and passes the mix-time reach test forever. The number of saved runs grows even after their frames age out of the documented host-time history window for a pause.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: design
- cause: release expiry compares only mix timestamps
- confidence: sure

## A paged voice loses the unsaved step-send counts of subjects that left it
- where: src/engine/voice/gone/revive.ts:148 (pageSends)
- scenario: Probe a described stateful voice whose fixed steps send events, then drop the subject before another send can page its log. Retire the voice and let it page out while the subject's leaving record is still retained. Paging packs the leaving record, but `pageSends` only visits current subject records. Seeking to before the drop restores the old subject with a zero send count or an older paged count. If restoring and probing the subject rebuilds its state and repeats previously sent steps, that count lets their events through again.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: the final send-log flush omits detached subject records
- confidence: sure

## Paging a retired voice can remove release history from a patch that still plays
- where: src/engine/voice/gone/revive.ts:129 (pageVoice)
- scenario: Cue one motion patch in two voices and retire the older described voice while the newer one keeps playing. Drop a motion subject shortly before the old voice leaves memory, so the drop is still inside the history window. Paging the old voice flushes the shared patch's releases using the newer voice's owner id and empties the shared array. A seek within memory to before the drop skips loading the store and can no longer restore the released run for the live voice.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: unconditional patch-level flush at voice-level eviction
- confidence: sure

## The missing paged voice check skips an earlier paused frame at the retirement timestamp
- where: src/engine/voice/gone/revive.ts:106 (Outs.missing)
- scenario: Pause the mix, read a frame while a described voice is live, then retire it in a later frame at the same mix time. Resume and let the voice and frames page out. If the store returns the older frame but omits the voice record, a prepared seek to that frame passes the missing-voice check because the target time equals the retirement time. The seek proceeds without the voice that should still play in the earlier frame.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts
- size: function
- cause: strict mix-time comparison cannot distinguish tied frames
- confidence: sure

## Files read
src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 8 findings, files read: 3 -->
