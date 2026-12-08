## Revived voices lose their explicit spatial bounds
- where: src/engine/voice/gone/revive.ts:266 (reviveVoice)
- scenario: Cue a described voice with a signal weight and a within finder that admits only one placed subject. After the voice finishes and pages out, prepare and seek back into its lifetime. The revived voice has a null bound, so an excluded subject can contribute through the normal fold even though the same finder excluded it in the original frame.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: line
- cause: revival skips cue-time bound setup
- confidence: sure

## Stretch paging can omit the stretch active at a historical read after out-of-order retargets
- where: src/engine/voice/gone/lives.ts:290 (byFrame)
- scenario: On an established motion, schedule a change at voice time 300 in mix frame 100, then schedule a change at voice time 200 in mix frame 150. Play past both until their predecessors are paged, then prepare a read at mix time 250 with a store that returns the documented latest record at or before the query and every later record. The stretch starting at 200 is stored under frame 100 because the change scheduled there ends it. The predecessor starting before 200 is stored under frame 150 and wins the store's cutoff selection, so the read misses the change active at 250.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts, src/types/history.ts
- size: design
- cause: archive ordering uses change creation rather than stretch coverage
- confidence: sure

## Revived motion patches lose their channel's geometry
- where: src/engine/voice/gone/revive.ts:265 (reviveVoice)
- scenario: Cue a described spring on a quaternion channel and have history.revive construct a fresh spring. Once the voice is paged, prepare and seek or project into the spring's motion. The archived runs come back, but the fresh patch still has no channel space configured, so interpolation uses the generic numeric law instead of the quaternion law. New targets after a seek also lose the shortest-path configuration on angle channels.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts, src/engine/voice/cue.ts
- size: function
- cause: revival validates the motion channel without applying it
- confidence: sure

## The stretch paging cache keeps forgotten object subjects alive
- where: src/engine/voice/gone/lives.ts:342 (prune)
- scenario: Advance an object subject's motion after two scheduled changes from one frame, far enough to prune the first predecessor while the second predecessor remains in memory. Then let go of the subject without an explicit drop. The open-frame cache holds it as a strong Map key, preventing the motion's weak subject registry from collecting it, and without another probe there is no prune to remove the key. Repeating this with discarded subjects grows the live patch's cache.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts, src/values/motion/motions.ts
- size: function
- cause: strong cache keys bypass weak subject ownership
- confidence: sure

## Whole-voice paging drops the remaining send log of a departed subject
- where: src/engine/voice/gone/revive.ts:163 (pageSends)
- scenario: Let a described fixed-step voice send events and finish at mix time 100, then drop its subject at 150 while the finished voice still resides in history. With a 100 ms history window, sync at 210. The voice is old enough to page and its subject's leaving is still retained, so packVoice archives the leaving record. pageSends only scans current keys and misses the leaving's WeakMap send log. A seek back to a frame in that life between its last snapshot and its last send can then send steps again that the original run already sent by the target frame.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts, src/engine/history/leave-expiry.ts
- size: function
- cause: send log traversal excludes departed records
- confidence: sure

## Files read

src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 5 findings, files read: 2 -->
